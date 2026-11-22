# Donation Matcher – Quick Start Guide

**⏱️ Time to Running**: 15-20 minutes  
**👥 Audience**: Hackathon participants, beginner developers  
**📋 Prerequisites**: Node.js v18+, AWS account

---

## 🚀 Quick Start (3 Steps)

### Step 1: AWS Setup (10 minutes)

#### 1.1 Create IAM User
1. Go to [AWS Console](https://console.aws.amazon.com/) → IAM → Users
2. Click **Create user**
3. Username: `donation-matcher-student`
4. Enable **Programmatic access** → Next

#### 1.2 Attach This Policy
Click **Attach policies directly** → **Create policy** → JSON tab → Paste:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "bedrock:InvokeModel",
      "Resource": [
        "arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-haiku-20240307-v1:0",
        "arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-5-sonnet-20241022-v2:0"
      ]
    }
  ]
}
```

Click **Next** → Name: `BedrockInvokePolicy` → **Create policy**  
Go back → Attach `BedrockInvokePolicy` to user → **Create user**

#### 1.3 Save Credentials
- Download CSV with **Access Key ID** and **Secret Access Key**
- Keep them safe!

#### 1.4 Enable Bedrock
1. Go to [Bedrock Console](https://console.aws.amazon.com/bedrock/)
2. Click **Model access** (left sidebar)
3. Click **Enable specific models**
4. Check ✅ **Claude 3 Haiku**
5. Click **Request model access**
6. Wait ~30 seconds (usually instant)

---

### Step 2: Configure Project (2 minutes)

```bash
# Navigate to project
cd /Users/riteshsenthil/Documents/RiteshSenthil/Per/Hackathon/prep

# Install dependencies (if not already done)
npm install

# Edit .env file
# Replace YOUR_ACCESS_KEY_HERE and YOUR_SECRET_KEY_HERE with your actual credentials
```

**Edit `.env`**:
```bash
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIA...      # ← Paste your Access Key ID here
AWS_SECRET_ACCESS_KEY=...      # ← Paste your Secret Access Key here
BEDROCK_MODEL_ID=anthropic.claude-3-haiku-20240307-v1:0
PORT=3000
```

---

### Step 3: Run and Test (5 minutes)

#### 3.1 Start Server
```bash
npm start
```

**Expected Output**:
```
◇ injected env (5) from .env
[INFO] Donation Matcher server running on http://localhost:3000
[INFO] Using Bedrock model: anthropic.claude-3-haiku-20240307-v1:0
[INFO] Loaded 6 organizations from CSV
```

#### 3.2 Open Browser
Navigate to: **http://localhost:3000**

#### 3.3 Test the App
Run these 3 test cases:

**✅ Test 1: Mini-Fridge (Should Match)**
- Description: `working mini-fridge, clean, 3 years old`
- Transport: Select `I need pickup`
- Click **Find Matches**
- Expected: **Habitat ReStore** appears in 2-3 seconds

**✅ Test 2: Canned Food (Should Match)**
- Description: `10 cans of soup and beans`
- Transport: Select `I can drop it off`
- Click **Find Matches**
- Expected: **Hope Food Pantry** appears in 2-3 seconds

**✅ Test 3: Broken Mattress (No Match)**
- Description: `old mattress with some stains`
- Transport: Either option
- Click **Find Matches**
- Expected: **No matches found** message appears

---

## ✅ Success Checklist

- [ ] Server starts without errors
- [ ] Browser loads form at http://localhost:3000
- [ ] Test 1 returns Habitat ReStore
- [ ] Test 2 returns Hope Food Pantry
- [ ] Test 3 shows "No matches found"
- [ ] Console logs show token usage
- [ ] Response time is 2-4 seconds

**If all checked: 🎉 You're done!**

---

## 🐛 Troubleshooting

### Problem: "AI service not configured"
**Solution**: Enable Bedrock model access
1. Go to: https://console.aws.amazon.com/bedrock/home#/modelaccess
2. Click **Enable specific models**
3. Check **Claude 3 Haiku**
4. Click **Request model access**

---

### Problem: "AccessDeniedException"
**Solution**: Attach IAM policy
1. Go to IAM → Users → donation-matcher-student
2. Click **Add permissions** → **Attach policies directly**
3. Search for `BedrockInvokePolicy`
4. Check the box and click **Add permissions**

---

### Problem: Server won't start
**Solution**: Check Node.js version
```bash
node --version  # Must be v18 or higher
```

If version is too old:
- Download latest from https://nodejs.org
- Install and restart terminal

---

### Problem: "Network error"
**Solution**: Check if server is running
```bash
# Should see server logs in terminal
# If not, run:
npm start
```

---

### Problem: Very slow response (>10 seconds)
**Cause**: Cold start (first call after idle)  
**Solution**: Wait it out (only happens once), subsequent calls are faster

---

## 📚 What's in This Project?

```
donation-matcher/
├── server.js              # Backend (Express + Bedrock)
├── public/
│   ├── index.html        # Frontend UI
│   └── styles.css        # Styling
├── data/
│   └── organizations.csv # 6 sample nonprofits
├── .env                  # Your AWS credentials (keep secret!)
├── package.json          # Dependencies
└── README.md             # Full documentation
```

---

## 🎓 How It Works

1. **User Input**: You describe an item (e.g., "mini-fridge")
2. **Frontend**: Sends description to server via POST request
3. **Backend**: Loads organizations from CSV
4. **AI Prompt**: Builds a prompt with item + organizations
5. **Bedrock**: Claude AI matches item to organizations
6. **Response**: Server returns matches as JSON
7. **Display**: Frontend shows organization cards

---

## 💡 Customization Ideas

### Add Your Own Organizations
Edit `data/organizations.csv`:
```csv
name,accepts,does_not_accept,offers_pickup,pickup_rules,drop_off_address,contact
My Local Food Bank,"food, canned goods","appliances",no,,123 Charity St,(555) 111-2222
```

### Change AI Model
Edit `.env`:
```bash
# Switch to more accurate (but slower/expensive) model
BEDROCK_MODEL_ID=anthropic.claude-3-5-sonnet-20241022-v2:0
```

### Customize UI
Edit `public/index.html` and `public/styles.css`

---

## 💰 Cost

**Free Tier** (first 2 months):
- ~200 queries with Haiku model
- After that: $0.00025 per query (less than a penny!)

**Recommendation**: Use Haiku for learning and demos

---

## 📞 Need Help?

1. Check **README.md** for detailed docs
2. Check **DESIGN.md** for architecture
3. Check **TEST_RESULTS.md** for test info
4. Review server console logs for errors

---

## 🎯 Next Steps

### For Learning:
- Read `server.js` to understand Bedrock integration
- Modify prompt in `buildPrompt()` function
- Add more organizations to CSV
- Change the UI design

### For Hackathons:
- Deploy to AWS (Lambda + API Gateway + S3)
- Add database (DynamoDB or PostgreSQL)
- Add geolocation filtering
- Add user accounts
- Add donation history tracking
- Add photos of organizations

### For Portfolio:
- Add your local nonprofits
- Deploy publicly (Vercel, Netlify, AWS Amplify)
- Add Google Maps integration
- Add email notifications to organizations
- Add social sharing features

---

## ⚡ Pro Tips

1. **Cold Start**: First AI call takes 3-5s, then 2s after
2. **Token Usage**: Watch console logs to track free tier usage
3. **Model Switch**: Haiku is fast/cheap, Sonnet is accurate/expensive
4. **CSV Limits**: Works great up to ~50 organizations
5. **Error Messages**: Check browser console (F12) for frontend errors
6. **Testing**: Use `node test-csv.js` to validate CSV changes

---

## 🏆 Success Criteria

You've successfully completed the setup if:
- ✅ Server runs without errors
- ✅ All 3 test cases work correctly
- ✅ Response time is 2-4 seconds
- ✅ Console shows token usage logs
- ✅ No error messages in browser console

**Congratulations! You've built an AI-powered donation matcher! 🎉**

---

**Ready to Code?** Follow the 3 steps above and you'll be running in 15-20 minutes!
