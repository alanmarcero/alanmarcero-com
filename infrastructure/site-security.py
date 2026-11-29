"""Apply the site's security settings from GitHub Actions."""
import copy
import hashlib
from http.client import HTTPConnection, HTTPSConnection
import json
import os
from pathlib import Path
import re
import subprocess
import sys

HOST = "alanmarcero.com"
FUNCTION = "alanmarcero-clean-urls"
CACHE_DISABLED = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad"
LAMBDA_ORIGIN_POLICY = "b689b0a8-53d0-40ab-baf2-68738e2966ac"
PUBLIC_ACCESS_BLOCK = dict.fromkeys(
    ("BlockPublicAcls", "IgnorePublicAcls", "BlockPublicPolicy", "RestrictPublicBuckets"), True
)


class AwsError(RuntimeError):
    def __init__(self, service, operation, stderr):
        match = re.search(r"An error occurred \(([^)]+)\)", stderr)
        self.code = match[1] if match else "CLI error"
        super().__init__(f"{service} {operation}: {self.code}")


def aws(service, operation, *args):
    result = subprocess.run(
        ["aws", service, operation, *args, "--output", "json", "--no-cli-pager"],
        capture_output=True, text=True, check=False,
    )
    if result.returncode:
        raise AwsError(service, operation, result.stderr)
    return json.loads(result.stdout) if result.stdout.strip() else None


def distribution(dist_id):
    result = aws("cloudfront", "get-distribution", "--id", dist_id)
    return result["Distribution"], result["ETag"]


def apply_config(dist_id, current, updated, etag):
    if current != updated:
        aws("cloudfront", "update-distribution", "--id", dist_id, "--if-match", etag,
            "--distribution-config", json.dumps(updated))
        aws("cloudfront", "wait", "distribution-deployed", "--id", dist_id)


def rollback_config(dist_id, previous, attempted):
    if previous != attempted:
        live, etag = distribution(dist_id)
        if live["DistributionConfig"] == attempted:
            apply_config(dist_id, attempted, previous, etag)


def request(host, path, *, method="GET", tls=True, body=None, headers=None):
    connection = (HTTPSConnection if tls else HTTPConnection)(host, timeout=20)
    try:
        connection.request(method, path, body=body, headers=headers or {})
        response = connection.getresponse()
        return response.status, {key.lower(): value for key, value in response.getheaders()}
    finally:
        connection.close()


def verify_pages():
    for path in ("/", "/plugins", "/flights", "/stocks", "/neworleans"):
        status, _ = request(HOST, path)
        if status != 200:
            raise RuntimeError(f"CloudFront GET {path} returned {status}")


def contains_config(existing, expected):
    if isinstance(expected, dict):
        return isinstance(existing, dict) and all(
            contains_config(existing.get(key), value) for key, value in expected.items()
        )
    return existing == expected


def get_or_create(kind, config_key, config):
    name = config["Name"]
    response_key = config_key.removesuffix("Config")
    list_key = {"OriginAccessControl": "OriginAccessControlList"}.get(response_key, response_key + "List")
    args = ("--type", "custom") if kind != "origin-access-control" else ()
    plural = kind.removesuffix("y") + "ies" if kind.endswith("policy") else kind + "s"
    listing = aws("cloudfront", f"list-{plural}", *args)
    for item in listing.get(list_key, {}).get("Items", []):
        item = item.get(response_key, item)
        if item.get(config_key, item)["Name"] == name:
            if not contains_config(item.get(config_key, item), config):
                raise RuntimeError(f"The existing {kind} with this name has different settings")
            return item["Id"]
    result = aws("cloudfront", f"create-{kind}", f"--{kind}-config", json.dumps(config))
    return result[response_key]["Id"]


def attach_viewer_function(behavior, arn):
    associations = behavior.get("FunctionAssociations", {}).get("Items", [])
    for association in associations:
        if association["EventType"] == "viewer-request" and association["FunctionARN"] != arn:
            raise RuntimeError("The behavior already has a different viewer-request function")
    associations = [item for item in associations if item["EventType"] != "viewer-request"]
    associations.append({"FunctionARN": arn, "EventType": "viewer-request"})
    behavior["FunctionAssociations"] = {"Quantity": len(associations), "Items": associations}


def apply_edge(dist_id):
    fn_config = json.dumps({"Comment": "Site clean URLs", "Runtime": "cloudfront-js-2.0"})
    source = Path(__file__).with_name("clean-urls.js").resolve()
    try:
        described = aws("cloudfront", "describe-function", "--name", FUNCTION)
    except AwsError as error:
        if error.code != "NoSuchFunctionExists":
            raise
        written = aws("cloudfront", "create-function", "--name", FUNCTION,
                      "--function-config", fn_config, "--function-code", f"fileb://{source}")
    else:
        written = aws("cloudfront", "update-function", "--name", FUNCTION,
                      "--if-match", described["ETag"], "--function-config", fn_config,
                      "--function-code", f"fileb://{source}")
    published = aws("cloudfront", "publish-function", "--name", FUNCTION, "--if-match", written["ETag"])
    print("Clean URL function published.", flush=True)
    arn = published["FunctionSummary"]["FunctionMetadata"]["FunctionARN"]
    security_headers = get_or_create("response-headers-policy", "ResponseHeadersPolicyConfig", {
        "Name": "alanmarcero-site-security-headers",
        "SecurityHeadersConfig": {
            "StrictTransportSecurity": {"AccessControlMaxAgeSec": 31536000, "Override": True},
            "ContentTypeOptions": {"Override": True},
            "ContentSecurityPolicy": {
                "ContentSecurityPolicy": "base-uri 'self'; object-src 'none'; frame-ancestors 'self'",
                "Override": True,
            },
            "FrameOptions": {"FrameOption": "SAMEORIGIN", "Override": True},
        },
    })
    # Publishing an associated function can change the distribution's ETag.
    aws("cloudfront", "wait", "distribution-deployed", "--id", dist_id)
    dist, etag = distribution(dist_id)
    current = dist["DistributionConfig"]
    updated = copy.deepcopy(current)
    behavior = updated["DefaultCacheBehavior"]
    attach_viewer_function(behavior, arn)
    behavior.update(ViewerProtocolPolicy="redirect-to-https", ResponseHeadersPolicyId=security_headers)
    apply_config(dist_id, current, updated, etag)
    status, headers = request(HOST, "/", tls=False)
    if status != 301 or headers.get("location") != f"https://{HOST}/":
        raise RuntimeError("The HTTP homepage did not redirect to HTTPS")
    status, headers = request(HOST, "/")
    expected = {"strict-transport-security", "x-content-type-options", "content-security-policy", "x-frame-options"}
    if status != 200 or not expected <= headers.keys():
        raise RuntimeError("The HTTPS homepage is missing security headers")
    status, headers = request(HOST, "/pages/flights/index.html")
    if status != 301 or headers.get("location") not in ("/flights", f"https://{HOST}/flights"):
        raise RuntimeError("The flights page did not redirect to its clean URL")
    print("HTTPS, response headers, and clean URLs verified.", flush=True)


def apply_contact(dist_id):
    dist, etag = distribution(dist_id)
    current = dist["DistributionConfig"]
    updated = copy.deepcopy(current)
    paths = {item["PathPattern"]: item for item in updated["CacheBehaviors"]["Items"]}
    if any(path not in paths for path in ("/api", "/api/contact")):
        raise RuntimeError("The expected API cache behaviors are missing")
    published = aws("cloudfront", "describe-function", "--name", FUNCTION, "--stage", "LIVE")
    arn = published["FunctionSummary"]["FunctionMetadata"]["FunctionARN"]
    for path in ("/api", "/api/contact"):
        paths[path]["OriginRequestPolicyId"] = LAMBDA_ORIGIN_POLICY
        paths[path]["ViewerProtocolPolicy"] = "https-only"
    attach_viewer_function(paths["/api/contact"], arn)
    paths["/api/contact"]["CachePolicyId"] = CACHE_DISABLED
    # Disable older TTL and forwarding fields when the existing behavior uses legacy settings.
    for key in ("ForwardedValues", "MinTTL", "DefaultTTL", "MaxTTL"):
        paths["/api/contact"].pop(key, None)
    apply_config(dist_id, current, updated, etag)
    try:
        status, headers = request(HOST, "/api/contact", method="OPTIONS")
        if status != 405 or headers.get("allow") != "POST":
            raise RuntimeError(f"Contact method handling returned {status}")
        body = b"{"
        status, headers = request(HOST, "/api/contact", method="POST", body=body, headers={
            "Content-Type": "application/json",
            "Origin": f"https://{HOST}",
            "x-amz-content-sha256": hashlib.sha256(body).hexdigest(),
        })
        if status != 400 or headers.get("cache-control") != "no-store":
            raise RuntimeError(f"Contact validation returned {status}; expected an uncached 400")
        status, _ = request(HOST, "/api")
        if status != 200:
            raise RuntimeError(f"Playlist endpoint returned {status}")
    except (RuntimeError, OSError):
        rollback_config(dist_id, current, updated)
        raise
    print("Contact origin policy, method handling, and playlist routing verified.", flush=True)


def apply_private_origin(dist_id, bucket):
    dist, etag = distribution(dist_id)
    current = dist["DistributionConfig"]
    updated = copy.deepcopy(current)
    origin_id = updated["DefaultCacheBehavior"]["TargetOriginId"]
    origin = next(item for item in updated["Origins"]["Items"] if item["Id"] == origin_id)
    prefix = re.escape(bucket)
    endpoint = re.fullmatch(prefix + r"\.s3(?:-website[.-]|[.-])([\w-]+)\.amazonaws\.com", origin["DomainName"])
    if not endpoint:
        raise RuntimeError("The default origin is not the expected S3 bucket")
    rest_host = f"{bucket}.s3.{endpoint[1]}.amazonaws.com"

    oac = origin.get("OriginAccessControlId") or get_or_create("origin-access-control", "OriginAccessControlConfig", {
        "Name": "alanmarcero-site-s3",
        "SigningProtocol": "sigv4",
        "SigningBehavior": "always",
        "OriginAccessControlOriginType": "s3",
    })
    try:
        policy = json.loads(aws("s3api", "get-bucket-policy", "--bucket", bucket)["Policy"])
    except AwsError as error:
        if error.code != "NoSuchBucketPolicy":
            raise
        policy = {"Version": "2012-10-17", "Statement": []}
    grant = {
        "Sid": "AllowSiteCloudFrontRead",
        "Effect": "Allow",
        "Principal": {"Service": "cloudfront.amazonaws.com"},
        "Action": "s3:GetObject",
        "Resource": f"arn:aws:s3:::{bucket}/*",
        "Condition": {"StringEquals": {"AWS:SourceArn": dist["ARN"]}},
    }
    statements = policy["Statement"]
    if isinstance(statements, dict):
        statements = [statements]
    if grant not in statements:
        policy["Statement"] = [entry for entry in statements if entry.get("Sid") != grant["Sid"]] + [grant]
        aws("s3api", "put-bucket-policy", "--bucket", bucket, "--policy", json.dumps(policy))
        print("CloudFront read grant added to the bucket policy.", flush=True)

    origin.pop("CustomOriginConfig", None)
    origin.update(DomainName=rest_host, S3OriginConfig={"OriginAccessIdentity": ""}, OriginAccessControlId=oac)
    updated["DefaultRootObject"] = "index.html"
    apply_config(dist_id, current, updated, etag)

    try:
        # Verify the new origin with a cold cache before blocking the old endpoint.
        invalidation = aws("cloudfront", "create-invalidation", "--distribution-id", dist_id, "--paths", "/*")
        aws("cloudfront", "wait", "invalidation-completed", "--distribution-id", dist_id,
            "--id", invalidation["Invalidation"]["Id"])
        verify_pages()
    except (AwsError, RuntimeError, OSError):
        rollback_config(dist_id, current, updated)
        raise

    aws("s3api", "put-public-access-block", "--bucket", bucket,
        "--public-access-block-configuration", json.dumps(PUBLIC_ACCESS_BLOCK))
    status, _ = request(rest_host, "/index.html", method="HEAD")
    if status != 403:
        raise RuntimeError(f"Anonymous S3 access returned {status}; expected 403")
    verify_pages()
    print("S3 access blocked publicly; site and unlisted pages verified through CloudFront.", flush=True)


def check_access(dist_id, bucket):
    dist, _ = distribution(dist_id)
    arn = dist["ARN"]
    principal = aws("sts", "get-caller-identity")["Arn"]
    checks = {
        arn: ["cloudfront:UpdateDistribution", "cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"],
        f"{arn.rsplit(':', 1)[0]}:function/{FUNCTION}": [
            "cloudfront:DescribeFunction", "cloudfront:UpdateFunction", "cloudfront:PublishFunction"
        ],
        f"arn:aws:s3:::{bucket}": ["s3:GetBucketPolicy", "s3:PutBucketPolicy", "s3:PutBucketPublicAccessBlock"],
        "*": [
            "cloudfront:ListResponseHeadersPolicies", "cloudfront:CreateResponseHeadersPolicy",
            "cloudfront:ListOriginAccessControls", "cloudfront:CreateOriginAccessControl",
        ],
    }
    if ":iam::" not in principal:
        print("IAM simulation unavailable for this credential type. CloudFront read succeeded.", flush=True)
        return
    for resource, actions in checks.items():
        try:
            result = aws("iam", "simulate-principal-policy", "--policy-source-arn", principal,
                         "--resource-arns", resource, "--action-names", *actions)
        except AwsError as error:
            print(f"IAM simulation unavailable ({error.code}). CloudFront read succeeded.", flush=True)
            return
        for evaluation in result["EvaluationResults"]:
            print(f'{evaluation["EvalActionName"]}: {evaluation["EvalDecision"]}', flush=True)


if __name__ == "__main__":
    command = sys.argv[1]
    distribution_id = os.environ["CLOUDFRONT_DISTRIBUTION_ID"]
    bucket_name = os.environ["S3_BUCKET_NAME"]
    try:
        if command == "check":
            check_access(distribution_id, bucket_name)
        elif command == "edge":
            apply_edge(distribution_id)
        elif command == "contact":
            apply_contact(distribution_id)
        elif command == "s3":
            apply_private_origin(distribution_id, bucket_name)
        else:
            raise RuntimeError("Unknown site security operation")
    except (RuntimeError, OSError) as error:
        sys.exit(str(error))
