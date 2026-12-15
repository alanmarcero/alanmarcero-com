"""Idempotently configure the CloudFront /api/stonks/* cache behavior pointing to lambda-api."""
import copy
import json
import os
import subprocess
import sys

DIST_ID = os.environ.get("CLOUDFRONT_DISTRIBUTION_ID", "E2FU7KCQE0ZEZB")
ORIGIN_ID = "lambda-api"
PATH_PATTERN = "/api/stonks/*"
# Managed-UseOriginCacheControlHeaders-QueryStrings
CACHE_POLICY_ID = "4cc15a8a-d715-48a4-82b8-cc0b614638fe"
# Managed-AllViewerExceptHostHeader
ORIGIN_REQUEST_POLICY_ID = "b689b0a8-53d0-40ab-baf2-68738e2966ac"


def aws(*args):
    res = subprocess.run(
        ["aws", *args, "--output", "json", "--no-cli-pager"],
        capture_output=True, text=True, check=False,
    )
    if res.returncode != 0:
        raise RuntimeError(f"aws {' '.join(args)} failed:\n{res.stderr}")
    return json.loads(res.stdout) if res.stdout.strip() else None


def desired_behavior():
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
        "CachePolicyId": CACHE_POLICY_ID,
        "OriginRequestPolicyId": ORIGIN_REQUEST_POLICY_ID,
        "GrpcConfig": {"Enabled": False},
    }


def main():
    res = aws("cloudfront", "get-distribution-config", "--id", DIST_ID)
    etag = res["ETag"]
    current = res["DistributionConfig"]
    updated = copy.deepcopy(current)

    items = updated.setdefault("CacheBehaviors", {"Quantity": 0, "Items": []}).setdefault("Items", [])
    target = desired_behavior()
    existing_idx = next((i for i, b in enumerate(items) if b.get("PathPattern") == PATH_PATTERN), None)
    if existing_idx is not None:
        if items[existing_idx] == target:
            print(f"CloudFront behavior {PATH_PATTERN} already up to date.")
            return
        items[existing_idx] = target
    else:
        # Place before /api so /api/stonks/* matches specifically.
        items.insert(0, target)
    updated["CacheBehaviors"]["Quantity"] = len(items)

    aws(
        "cloudfront", "update-distribution",
        "--id", DIST_ID,
        "--if-match", etag,
        "--distribution-config", json.dumps(updated),
    )
    print(f"Updated CloudFront {DIST_ID} with {PATH_PATTERN}; waiting for deployment...")
    aws("cloudfront", "wait", "distribution-deployed", "--id", DIST_ID)
    print(f"CloudFront {DIST_ID} deployed successfully.")


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as err:
        sys.exit(str(err))
