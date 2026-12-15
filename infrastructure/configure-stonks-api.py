"""Idempotently configure the CloudFront /api/stonks/* cache behavior pointing to lambda-api."""
import copy
import json
import os
import subprocess
import sys

DIST_ID = os.environ.get("CLOUDFRONT_DISTRIBUTION_ID", "E2FU7KCQE0ZEZB")
ORIGIN_ID = "lambda-api"
PATH_PATTERN = "/api/stonks/*"
CACHE_POLICY_NAME = "alanmarcero-stonks-api-cache"
# Managed-AllViewerExceptHostHeader (preserves Lambda Function URL OAC SigV4 Host header)
ORIGIN_REQUEST_POLICY_ID = "b689b0a8-53d0-40ab-baf2-68738e2966ac"


def aws(*args):
    res = subprocess.run(
        ["aws", *args, "--output", "json", "--no-cli-pager"],
        capture_output=True, text=True, check=False,
    )
    if res.returncode != 0:
        raise RuntimeError(f"aws {' '.join(args)} failed:\n{res.stderr}")
    return json.loads(res.stdout) if res.stdout.strip() else None


def get_or_create_cache_policy():
    """Cache policy that honors origin Cache-Control and keys on query strings without forwarding Host."""
    listing = aws("cloudfront", "list-cache-policies", "--type", "custom")
    for item in listing.get("CachePolicyList", {}).get("Items", []):
        policy = item.get("CachePolicy", {})
        if policy.get("CachePolicyConfig", {}).get("Name") == CACHE_POLICY_NAME:
            return policy["Id"]

    config = {
        "Name": CACHE_POLICY_NAME,
        "Comment": "Honor origin Cache-Control and cache by query string for /api/stonks/* without forwarding Host",
        "DefaultTTL": 0,
        "MaxTTL": 3600,
        "MinTTL": 0,
        "ParametersInCacheKeyAndForwardedToOrigin": {
            "EnableAcceptEncodingGzip": True,
            "EnableAcceptEncodingBrotli": True,
            "HeadersConfig": {"HeaderBehavior": "none"},
            "CookiesConfig": {"CookieBehavior": "none"},
            "QueryStringsConfig": {"QueryStringBehavior": "all"},
        },
    }
    created = aws("cloudfront", "create-cache-policy", "--cache-policy-config", json.dumps(config))
    print(f"Created cache policy {CACHE_POLICY_NAME}: {created['CachePolicy']['Id']}", flush=True)
    return created["CachePolicy"]["Id"]


def desired_behavior(cache_policy_id):
    return {
        "PathPattern": PATH_PATTERN,
        "TargetOriginId": ORIGIN_ID,
        "TrustedSigners": {"Enabled": False, "Quantity": 0},
        "TrustedKeyGroups": {"Enabled": False, "Quantity": 0},
        "ViewerProtocolPolicy": "https-only",
        "AllowedMethods": {
            "Quantity": 2,
            "Items": ["HEAD", "GET"],
            "CachedMethods": {"Quantity": 2, "Items": ["HEAD", "GET"]},
        },
        "SmoothStreaming": False,
        "Compress": True,
        "LambdaFunctionAssociations": {"Quantity": 0},
        "FunctionAssociations": {"Quantity": 0},
        "FieldLevelEncryptionId": "",
        "CachePolicyId": cache_policy_id,
        "OriginRequestPolicyId": ORIGIN_REQUEST_POLICY_ID,
        "GrpcConfig": {"Enabled": False},
    }


def main():
    cache_policy_id = get_or_create_cache_policy()
    res = aws("cloudfront", "get-distribution-config", "--id", DIST_ID)
    etag = res["ETag"]
    current = res["DistributionConfig"]
    updated = copy.deepcopy(current)

    items = updated.setdefault("CacheBehaviors", {"Quantity": 0, "Items": []}).setdefault("Items", [])
    target = desired_behavior(cache_policy_id)
    existing_idx = next((i for i, b in enumerate(items) if b.get("PathPattern") == PATH_PATTERN), None)
    if existing_idx is not None:
        if items[existing_idx] == target:
            print(f"CloudFront behavior {PATH_PATTERN} already up to date.", flush=True)
            return
        items[existing_idx] = target
    else:
        items.insert(0, target)
    updated["CacheBehaviors"]["Quantity"] = len(items)

    aws(
        "cloudfront", "update-distribution",
        "--id", DIST_ID,
        "--if-match", etag,
        "--distribution-config", json.dumps(updated),
    )
    print(f"Updated CloudFront {DIST_ID} with {PATH_PATTERN}; waiting for deployment...", flush=True)
    aws("cloudfront", "wait", "distribution-deployed", "--id", DIST_ID)
    print(f"CloudFront {DIST_ID} deployed successfully.", flush=True)


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as err:
        sys.exit(str(err))
