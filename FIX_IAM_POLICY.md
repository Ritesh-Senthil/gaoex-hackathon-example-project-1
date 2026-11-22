# Fix IAM Policy - Critical Step

## 🎯 The Real Issue

The playground works because **you're logged in as the root account or an admin user** in the AWS console.

But your API calls use the **IAM user `donation-matcher-student`** which has **incomplete permissions**.

## ⚠️ What We Discovered

Test results showed TWO different errors:
1. **ValidationException** (Methods 1-2): Account authorization issue
2. **AccessDeniedException** (Method 3): IAM policy doesn't allow direct model access

Method 3 getting a different error means **the IAM policy is incomplete**.

## 🔧 How to Fix

### Step 1: Go to IAM Console

Open this link (I'll open it for you):
https://console.aws.amazon.com/iam/home#/users/donation-matcher-student

### Step 2: Update the Policy

1. Click on the **Permissions** tab
2. Find your Bedrock policy (probably named `BedrockAccessPolicy` or similar)
3. Click **Edit policy**
4. Switch to **JSON** tab
5. Replace the entire JSON with this:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "BedrockInvokeModelAccess",
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream"
      ],
      "Resource": [
        "arn:aws:bedrock:*::foundation-model/*",
        "arn:aws:bedrock:*:505464394542:inference-profile/*",
        "arn:aws:bedrock:*:*:inference-profile/*"
      ]
    },
    {
      "Sid": "BedrockReadAccess",
      "Effect": "Allow",
      "Action": [
        "bedrock:ListFoundationModels",
        "bedrock:GetFoundationModel",
        "bedrock:ListInferenceProfiles",
        "bedrock:GetInferenceProfile"
      ],
      "Resource": "*"
    }
  ]
}
```

6. Click **Review policy**
7. Click **Save changes**

### Step 3: Wait 1-2 Minutes

IAM changes take a minute to propagate.

### Step 4: Re-test

```bash
cd /Users/riteshsenthil/Documents/RiteshSenthil/Per/Hackathon/prep
node test-invocation-methods.js
```

## 📋 Alternative: Attach AWS Managed Policy

If editing the custom policy is difficult, you can attach an AWS-managed policy instead:

1. Go to IAM user: https://console.aws.amazon.com/iam/home#/users/donation-matcher-student
2. Click **Permissions** tab
3. Click **Add permissions** → **Attach policies directly**
4. Search for: **AmazonBedrockFullAccess**
5. Check the box next to it
6. Click **Next** → **Add permissions**

**Note:** This gives broader permissions but will definitely work.

## 🎯 What Changed

The original policy had:
```json
"Resource": [
  "arn:aws:bedrock:us-east-2::foundation-model/*",
  "arn:aws:bedrock:us-east-2:505464394542:inference-profile/*"
]
```

The problem:
- ❌ Only `us-east-2` region (your client is in `us-east-1`)
- ❌ Missing wildcard for cross-region inference profiles

The new policy has:
```json
"Resource": [
  "arn:aws:bedrock:*::foundation-model/*",           // All regions, all models
  "arn:aws:bedrock:*:505464394542:inference-profile/*",  // Your profiles, all regions
  "arn:aws:bedrock:*:*:inference-profile/*"          // All inference profiles
]
```

This allows:
- ✅ Models in any region
- ✅ Your inference profiles in any region
- ✅ Cross-region inference profiles

## 🧪 Expected Result

After updating the policy, one of these methods should work:

**Most likely to work:**
- Method 2: Inference profile with us-east-1 client
- Method 3: Direct model ID in us-east-1

## ❓ Why Did Playground Work?

The Bedrock Playground in the AWS Console uses **YOUR console session credentials**, which are likely:
- Root account credentials, OR
- An admin IAM user with full permissions

The API uses the **IAM user credentials** from your `.env` file (`donation-matcher-student`), which have limited permissions.

This is actually a good security practice - the playground should have more access than programmatic API users. But for development, your IAM user needs the right permissions.

## 🚨 If Still Blocked After IAM Fix

If updating IAM policy doesn't work, there are two possibilities:

### Option A: Account-Level Bedrock Block
Your AWS account might need:
- A payment method on file
- AWS support approval for Bedrock access
- Account verification

**Action:** Add payment method at https://console.aws.amazon.com/billing/home#/paymentmethods

### Option B: Inference Profile Limitation
Your inference profile might only work in the console, not via API (rare but possible).

**Action:** Submit AWS support ticket using template in HANDOVER.md

## 📞 Quick Links

- **IAM User**: https://console.aws.amazon.com/iam/home#/users/donation-matcher-student
- **Bedrock Policies**: https://docs.aws.amazon.com/bedrock/latest/userguide/security-iam-awsmanpol.html
- **AWS Support**: https://console.aws.amazon.com/support/home

---

**Next Step:** Update the IAM policy and re-run the test!
