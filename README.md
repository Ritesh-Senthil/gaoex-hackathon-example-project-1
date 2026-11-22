# Donation Matcher

An AI-powered web application that helps users find the perfect nonprofit organization to donate their items. Built with Node.js, Express, and Amazon Bedrock (Claude AI).

## 🎯 Features

- **Smart Matching**: Uses AI to interpret everyday descriptions and match items to organizations
- **Pickup Support**: Filters organizations based on whether you need pickup service
- **Instant Results**: Get matches in 2-3 seconds
- **Beginner-Friendly**: Simple setup, runs locally, no deployment required

## 📋 Prerequisites

- **Node.js** v18 or higher ([Download](https://nodejs.org/))
- **AWS Account** with Bedrock access ([Sign up](https://aws.amazon.com/))
- **Text editor** (VS Code, Sublime, etc.)

## 🚀 Quick Start

### 1. AWS Setup (10 minutes)

#### Create IAM User
1. Go to [AWS Console](https://console.aws.amazon.com/) → IAM → Users
2. Click **Create user**
3. Username: `donation-matcher-student`
4. Enable **Programmatic access**
5. Click **Next**

#### Attach Bedrock Policy
Create an inline policy with this JSON:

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

#### Enable Bedrock Models
1. Go to [Bedrock Console](https://console.aws.amazon.com/bedrock/) → Model access
2. Click **Enable specific models**
3. Check **Claude 3 Haiku** and **Claude 3.5 Sonnet**
4. Click **Request model access**
5. Wait ~30 seconds for approval (usually instant)

#### Save Credentials
Download the CSV with your **Access Key ID** and **Secret Access Key**. Keep these secure!

---

### 2. Local Setup (5 minutes)

```bash
# Clone or download this project
cd donation-matcher

# Install dependencies
npm install

# Create .env file (copy from .env.example)
cp .env.example .env

# Edit .env and add your AWS credentials
# AWS_ACCESS_KEY_ID=AKIA...
# AWS_SECRET_ACCESS_KEY=...
```

---

### 3. Run the App

```bash
npm start
```

Open your browser to **http://localhost:3000**

You should see:
```
[INFO] Donation Matcher server running on http://localhost:3000
[INFO] Using Bedrock model: anthropic.claude-3-haiku-20240307-v1:0
[INFO] Loaded 6 organizations from CSV
```

---

## 🧪 Test Cases

### Test 1: Working Mini-Fridge (Needs Pickup)

**Input:**
- Description: `working mini-fridge, clean, 3 years old`
- Transport: `I need pickup`

**Expected Result:**
- Match: **Habitat ReStore**
- Reason: Accepts functional appliances and offers pickup for large items
- How: Call (555) 234-5678 to schedule pickup

---

### Test 2: Canned Food (Drop-off)

**Input:**
- Description: `10 cans of soup and beans`
- Transport: `I can drop it off`

**Expected Result:**
- Match: **Hope Food Pantry**
- Reason: Accepts non-perishable food donations
- How: Drop off at 123 Main St, Mon-Fri 9am-5pm

---

### Test 3: Broken Mattress (No Match)

**Input:**
- Description: `old mattress with some stains`
- Transport: Either

**Expected Result:**
- No matches found
- Reason: Most organizations cannot accept used mattresses due to health regulations

---

## 🛠️ Troubleshooting

### Error: "AI service not configured"

**Problem**: Bedrock model access not enabled

**Solution**:
1. Go to [Bedrock Console](https://console.aws.amazon.com/bedrock/home#/modelaccess)
2. Request access to Claude 3 Haiku
3. Wait for approval (usually <1 minute)

---

### Error: "AccessDeniedException"

**Problem**: IAM user doesn't have Bedrock permissions

**Solution**:
1. Go to IAM → Users → your user
2. Attach the Bedrock policy (see above)
3. Restart the server

---

### Error: "Failed to load organizations data"

**Problem**: CSV file not found or malformed

**Solution**:
1. Check that `data/organizations.csv` exists
2. Verify CSV has 6 rows (plus header)
3. Check for proper quote formatting in CSV

---

### Server starts but no organizations loaded

**Problem**: CSV parsing error

**Solution**:
Check server logs for CSV parsing errors. Make sure commas inside fields are properly quoted.

---

## 🔄 Switching AI Models

The app defaults to **Claude 3 Haiku** (fast, cheap). To use **Claude 3.5 Sonnet** (slower, more accurate):

**Edit `.env`:**
```bash
BEDROCK_MODEL_ID=anthropic.claude-3-5-sonnet-20241022-v2:0
```

**Restart server:**
```bash
# Ctrl+C to stop
npm start
```

**Tradeoffs:**
| Model | Speed | Cost/Query | Free Tier |
|-------|-------|------------|-----------|
| Haiku | ~2s | $0.00025 | 200 queries |
| Sonnet | ~3s | $0.003 | 16 queries |

---

## 📁 Project Structure

```
donation-matcher/
├── server.js              # Express server + Bedrock integration
├── public/
│   ├── index.html        # Single-page UI
│   └── styles.css        # Styling
├── data/
│   └── organizations.csv # 6 sample nonprofits
├── package.json          # Dependencies
├── .env                  # AWS credentials (NOT committed)
├── .env.example          # Template for .env
├── .gitignore            # Excludes .env, node_modules
├── README.md             # This file
├── DESIGN.md             # Architecture documentation
└── TASKS.md              # Build task tracker
```

---

## 💰 Cost & Free Tier

**AWS Bedrock Free Tier** (first 2 months):
- **Haiku**: ~50,000 input tokens + 10,000 output tokens
- **Typical query**: 600 input + 80 output tokens
- **Estimated free queries**: 200+ with Haiku

**After Free Tier**:
- Haiku: $0.00025 per query
- Sonnet: $0.003 per query (12x more expensive)

**Recommendation**: Use Haiku for development and testing.

---

## 🏗️ How It Works

1. **User Input**: User describes item and selects pickup/drop-off
2. **Frontend**: Validates input, sends POST to `/api/match`
3. **Backend**: Loads organizations from CSV, builds AI prompt
4. **Bedrock**: Claude AI interprets description and matches to organizations
5. **Response**: Server returns JSON with matches
6. **Display**: Frontend shows organization cards with donation instructions

---

## 🔒 Security Notes

- **Never commit `.env`** to Git (it's in `.gitignore`)
- **Don't share AWS credentials** publicly
- **Rotate keys** if accidentally exposed
- **Use IAM policies** with least privilege (InvokeModel only)

---

## 📝 Customizing Organizations

Edit `data/organizations.csv` to add your local nonprofits:

```csv
name,accepts,does_not_accept,offers_pickup,pickup_rules,drop_off_address,contact
Local Food Bank,"food, hygiene items","appliances, furniture",no,,123 Charity St,(555) 111-2222
```

**CSV Columns:**
- `name`: Organization name
- `accepts`: Comma-separated list of accepted items
- `does_not_accept`: Comma-separated exclusions
- `offers_pickup`: "yes" or "no"
- `pickup_rules`: Conditions for pickup (empty if no pickup)
- `drop_off_address`: Physical address
- `contact`: Phone number

---

## 🎓 Learning Objectives

This project teaches:
- **Node.js & Express**: Building RESTful APIs
- **AWS Bedrock**: Using managed AI services
- **Prompt Engineering**: Structuring AI prompts for reliable results
- **CSV Data**: Parsing and using structured data
- **Frontend JavaScript**: Fetch API, DOM manipulation
- **Error Handling**: User-friendly error messages

---

## 🐛 Known Limitations

- **Generic data**: Sample organizations are fictional
- **No geolocation**: Doesn't filter by user's location
- **No persistence**: No database, results aren't saved
- **Simple validation**: Basic input sanitization only
- **Cold start**: First Bedrock call may take 3-5 seconds

---

## 🚢 Deployment (Optional)

For production deployment:
1. **Frontend**: Deploy to Vercel, Netlify, or AWS Amplify
2. **Backend**: Deploy to AWS Lambda + API Gateway (serverless)
3. **Database**: Replace CSV with DynamoDB or RDS
4. **Environment**: Use AWS Secrets Manager for credentials

---

## 📄 License

MIT License - Free to use for hackathons, education, and personal projects.

---

## 🙏 Credits

- **AI Model**: Claude 3 by Anthropic via Amazon Bedrock
- **Built for**: Hackathon workshops and beginner developers
- **Inspiration**: Real-world donation friction in college move-out events

---

## 📞 Support

Having issues? Check:
1. **Server logs**: Look for `[ERROR]` messages in console
2. **Browser console**: Check for network errors (F12 → Console)
3. **AWS Console**: Verify Bedrock model access is enabled
4. **Environment**: Confirm `.env` has correct credentials

---

**Happy Hacking! 🎉**
