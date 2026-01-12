# SkillTwin - Production Development Roadmap

## 🎯 PROJECT VISION
**SkillTwin** is an AI-powered career readiness platform that analyzes a student's resume, GitHub activity, and coding practice to provide:
- Real-time skill assessment and tracking
- Personalized learning roadmaps
- Interview simulation and preparation
- Job matching based on actual skills (not just resume keywords)

---

## 🔴 CRITICAL ISSUES - HARDCODED DATA FOUND

### Current State Analysis (January 2026)

#### ❌ **Hardcoded Mock Data Locations:**

1. **`src/context/AuthContext.tsx`** (Lines 63-93)
   - **Issue**: `mockStudentUser` with hardcoded name "Alex Student", email "alex@university.edu"
   - **Impact**: Every login shows same demo user regardless of real credentials
   - **Mock projects**: 2 fake projects (AI Study Assistant, Campus Connect) always appear
   - **Mock stats**: Fake GitHub stats (42 repos, 156 followers) and LeetCode stats (234 solved)

2. **`backend/src/routes/user.routes.js`** (Lines 9-17)
   - **Issue**: `defaultSkills` array with 8 hardcoded skills (JavaScript, React, TypeScript, etc.)
   - **Impact**: All new users get same skills regardless of actual experience
   - **Hardcoded values**: All skill metrics (mastery, stability, confidence, retention) are fake

3. **`backend/src/routes/user.routes.js`** (Lines 31-58)
   - **Issue**: Auto-creates demo user "alex@skilltwin.demo" if user doesn't exist
   - **Impact**: System always falls back to fake user instead of requiring real authentication

4. **`src/pages/recruiter/RecruiterDashboard.tsx`** (Line 79)
   - **Issue**: "Use mock data for demo" comment - using fake candidate data

5. **`src/pages/recruiter/JobManagement.tsx`** (Line 81)
   - **Issue**: "Mock data for demo" - fake job postings

6. **`src/pages/recruiter/ApplicationsReview.tsx`** (Line 70)
   - **Issue**: "Mock data for demo" - fake applications

---

## 🏗️ PRODUCTION ARCHITECTURE

### Phase 1: Authentication & User Management (Week 1-2)

#### Goals:
- Remove ALL mock data
- Implement real JWT-based authentication
- Create secure user registration/login flow

#### Tasks:

**Backend:**
- [ ] Install dependencies: `jsonwebtoken`, `bcryptjs`, `multer` (file uploads)
- [ ] Create authentication middleware (`backend/src/middleware/auth.js`)
- [ ] Add password field to User model (hashed with bcrypt)
- [ ] Implement `/api/auth/register` - Create new user account
- [ ] Implement `/api/auth/login` - Issue JWT token
- [ ] Implement `/api/auth/verify` - Verify JWT token validity
- [ ] Add JWT token to all protected routes

**Frontend:**
- [ ] **DELETE** all mock data from `AuthContext.tsx` (lines 63-93)
- [ ] Replace `login()` with real API call to `/api/auth/login`
- [ ] Replace `signup()` with real API call to `/api/auth/register`
- [ ] Store JWT token in localStorage (or secure httpOnly cookie)
- [ ] Add token to all API requests in `api.ts` (Authorization header)
- [ ] Implement token refresh mechanism
- [ ] Add proper error handling for auth failures

**Files to Modify:**
```
backend/src/routes/user.routes.js  - Add auth endpoints
backend/src/middleware/auth.js     - CREATE NEW
backend/src/models/User.model.js   - Add password field
src/context/AuthContext.tsx        - Remove ALL mock data
src/lib/api.ts                     - Add token interceptor
```

---

### Phase 2: Resume Upload & AI Analysis (Week 3-4)

#### Goals:
- Allow users to upload resume (PDF/DOCX)
- Parse resume using Gemini AI
- Extract skills, experience, education
- Generate initial skill assessment scores

#### Tasks:

**Backend:**
- [ ] Install: `multer`, `pdf-parse`, `mammoth` (DOCX parser)
- [ ] Create resume upload endpoint: `/api/users/resume/upload`
- [ ] Implement PDF text extraction
- [ ] Implement DOCX text extraction
- [ ] Create Gemini AI prompt for resume analysis:
  ```
  Analyze this resume and extract:
  1. Technical skills (with proficiency estimates 0-100)
  2. Years of experience per skill
  3. Projects and technologies used
  4. Education background
  5. Certifications
  Return JSON format.
  ```
- [ ] Create `/api/users/resume/analyze` - Send to Gemini, parse response
- [ ] Auto-create Skill documents from extracted skills
- [ ] Calculate initial mastery scores based on:
  - Years of experience
  - Project complexity
  - Keywords in resume
- [ ] Store resume file path in User model

**Frontend:**
- [ ] Create Resume Upload component (drag-drop or file picker)
- [ ] Add to Profile page or onboarding flow
- [ ] Show upload progress
- [ ] Display extracted skills for user confirmation
- [ ] Allow manual skill editing after extraction
- [ ] **REMOVE** hardcoded skills from user.routes.js

**Gemini Service Enhancement:**
```javascript
// backend/src/services/gemini.service.js
export async function analyzeResume(resumeText) {
  const prompt = `Analyze this resume and return JSON:
  {
    "skills": [
      {"name": "string", "category": "frontend|backend|algorithms|devops", 
       "yearsExperience": number, "proficiency": 0-100}
    ],
    "projects": [
      {"name": "string", "description": "string", "techStack": ["string"]}
    ],
    "education": {"degree": "string", "university": "string", "year": number},
    "totalYearsExperience": number
  }
  
  Resume Text:
  ${resumeText}`;
  
  const result = await model.generateContent(prompt);
  return JSON.parse(result.response.text());
}
```

**Files to Create/Modify:**
```
backend/src/routes/resume.routes.js       - CREATE NEW
backend/src/services/resume.service.js    - CREATE NEW
backend/src/services/gemini.service.js    - Add analyzeResume()
backend/src/models/User.model.js          - Add resumePath field
src/pages/Profile.tsx                     - Add resume upload UI
src/components/ResumeUpload.tsx           - CREATE NEW
```

---

### Phase 3: GitHub Integration (Week 5-6)

#### Goals:
- Connect user's GitHub account via OAuth
- Analyze repositories for tech stack
- Track commit frequency & consistency
- Generate coding activity metrics
- Validate skills claimed in resume

#### Tasks:

**Backend:**
- [ ] Install: `@octokit/rest` (GitHub API client)
- [ ] Implement GitHub OAuth flow:
  - `/api/auth/github` - Redirect to GitHub
  - `/api/auth/github/callback` - Handle OAuth callback
- [ ] Store GitHub access token (encrypted) in User model
- [ ] Create `/api/github/sync` endpoint:
  - Fetch user's repositories
  - Analyze languages used (GitHub API)
  - Calculate commit frequency (last 30/60/90 days)
  - Detect frameworks/libraries from package.json, requirements.txt
- [ ] Create skill validation logic:
  - If resume says "React expert" but no React repos → Lower confidence score
  - If 50+ commits in last month → Increase stability score
  - If consistent contributions → Increase retention score
- [ ] Store GitHub stats in User model

**Frontend:**
- [ ] Add "Connect GitHub" button in Profile
- [ ] Show GitHub connection status
- [ ] Display GitHub stats dashboard:
  - Total repos
  - Languages breakdown (pie chart)
  - Commit activity graph (last 3 months)
  - Top repositories
- [ ] Show skill validation badges:
  - ✅ "Verified via GitHub" for skills found in repos
  - ⚠️ "Not found in GitHub" for claimed skills without evidence

**GitHub Analysis Algorithm:**
```javascript
// Skill confidence adjustment based on GitHub activity
function calculateGitHubSkillBoost(skill, githubData) {
  let boost = 0;
  
  // Check if skill appears in repo languages
  if (githubData.languages.includes(skill.name)) {
    boost += 20; // Base verification bonus
    
    // Recent activity bonus
    const recentCommits = githubData.commitsLast30Days;
    if (recentCommits > 50) boost += 15;
    else if (recentCommits > 20) boost += 10;
    else if (recentCommits > 5) boost += 5;
    
    // Consistency bonus
    if (githubData.commitStreakDays > 30) boost += 10;
  } else {
    // Penalty for claiming skill without GitHub evidence
    boost -= 10;
  }
  
  return boost;
}
```

**Files to Create/Modify:**
```
backend/src/routes/github.routes.js       - CREATE NEW
backend/src/services/github.service.js    - Enhance existing
backend/src/models/User.model.js          - Add githubToken, githubStats
src/pages/Profile.tsx                     - Add GitHub connect section
src/components/GitHubStats.tsx            - CREATE NEW
```

---

### Phase 4: LeetCode Integration (Optional - Week 7)

#### Goals:
- Verify DSA skills via LeetCode profile
- Import solved problems count
- Track problem difficulty distribution
- Boost algorithm skill scores

#### Tasks:

**Backend:**
- [ ] LeetCode has no official API - use web scraping or GraphQL endpoint
- [ ] Install: `cheerio` or `puppeteer` for scraping
- [ ] Create `/api/leetcode/verify/:username` endpoint
- [ ] Scrape user profile for:
  - Total problems solved
  - Easy/Medium/Hard breakdown
  - Contest rating (if available)
  - Recent submissions
- [ ] Update "Data Structures" and "Algorithms" skill scores based on:
  - Total solved > 200 → Mastery +30
  - Hard problems > 50 → Confidence +20
  - Recent activity → Stability +15

**Frontend:**
- [ ] Add "Connect LeetCode" in Profile
- [ ] Display LeetCode stats card
- [ ] Show verified algorithm skills

**Note:** LeetCode scraping may be unreliable. Alternative: Manual verification where user uploads screenshot.

---

### Phase 5: Dynamic Skill Tracking & Practice (Week 8-9)

#### Goals:
- Track real practice sessions (not hardcoded)
- Update skill scores dynamically
- Implement skill decay algorithm
- Real-time readiness calculation

#### Tasks:

**Backend:**
- [ ] Create `/api/activities/record` - Log practice session:
  ```json
  {
    "skillId": "string",
    "activityType": "coding|reading|project|interview-prep",
    "duration": number (minutes),
    "performanceScore": 0-100
  }
  ```
- [ ] Implement skill score update algorithm:
  - Mastery: Increases with practice hours
  - Stability: Based on consistency (decay if not practiced)
  - Confidence: Performance in simulations
  - Retention: Long-term practice pattern
- [ ] Create skill decay job (runs daily):
  - If skill not practiced in 7 days → Stability -5
  - If skill not practiced in 30 days → Stability -20, Retention -10
- [ ] Recalculate readiness score after each activity

**Frontend:**
- [ ] Add "Log Practice" button on SkillTwin page
- [ ] Create practice session form
- [ ] Show practice history timeline
- [ ] Real-time skill charts (no hardcoded values)

---

### Phase 6: Recruiter Features - Real Data (Week 10-11)

#### Goals:
- Remove mock job/application data
- Allow recruiters to post real jobs
- Enable real student applications
- Skill-based candidate matching

#### Tasks:

**Backend:**
- [ ] Implement `/api/jobs/create` - Recruiter creates job
- [ ] Implement `/api/applications/apply` - Student applies
- [ ] Create matching algorithm:
  ```javascript
  function calculateJobMatch(studentSkills, jobRequirements) {
    let matchScore = 0;
    for (let req of jobRequirements) {
      const skill = studentSkills.find(s => s.name === req.skill);
      if (skill && skill.mastery >= req.minMastery) {
        matchScore += req.weight;
      }
    }
    return matchScore / totalWeight * 100;
  }
  ```
- [ ] Add `/api/recruiter/candidates/search` - Filter by skills
- [ ] Add application status tracking (pending/reviewed/accepted/rejected)

**Frontend:**
- [ ] **REMOVE** all mock data from RecruiterDashboard.tsx
- [ ] **REMOVE** all mock data from JobManagement.tsx
- [ ] **REMOVE** all mock data from ApplicationsReview.tsx
- [ ] Replace with real API calls to fetch jobs/applications
- [ ] Add empty states: "No jobs posted yet" instead of fake data

---

## 📋 IMMEDIATE ACTION PLAN (Next 48 Hours)

### Priority 1: Remove Hardcoded Auth
1. **Delete mock user from AuthContext.tsx**
2. **Implement real login/signup API endpoints**
3. **Add JWT authentication**
4. **Test with real user accounts**

### Priority 2: Remove Hardcoded Skills
1. **Delete defaultSkills array from user.routes.js**
2. **Delete demo user auto-creation**
3. **Show empty state in dashboard if no skills**

### Priority 3: Create Resume Upload Flow
1. **Build resume upload endpoint**
2. **Integrate Gemini AI for parsing**
3. **Generate skills from resume content**

---

## 🎯 SUCCESS CRITERIA

### How to Know We're Done:
- ✅ No "Alex Student" or "alex@skilltwin.demo" anywhere in codebase
- ✅ Cannot access app without creating real account
- ✅ Skills appear ONLY after resume upload or manual entry
- ✅ GitHub connection shows REAL repos and commit history
- ✅ Skill scores change based on ACTUAL practice, not hardcoded values
- ✅ Dashboard shows empty state for new users, not fake data
- ✅ All data comes from MongoDB, not mock constants

---

## 🔧 TECHNICAL STACK

### Current:
- **Frontend**: React + TypeScript + Vite
- **Backend**: Node.js + Express
- **Database**: MongoDB Atlas
- **AI**: Google Gemini API

### To Add:
- **Auth**: JWT + bcrypt
- **File Upload**: Multer
- **PDF Parser**: pdf-parse
- **DOCX Parser**: mammoth
- **GitHub API**: @octokit/rest
- **LeetCode**: Web scraping (cheerio or puppeteer)

---

## 📊 DEVELOPMENT MILESTONES

| Week | Milestone | Deliverable |
|------|-----------|-------------|
| 1-2  | Authentication | Real login/signup, JWT tokens |
| 3-4  | Resume Analysis | Upload resume → Extract skills |
| 5-6  | GitHub Integration | Connect GitHub → Verify skills |
| 7    | LeetCode (Optional) | Verify DSA skills |
| 8-9  | Dynamic Skills | Real practice tracking |
| 10-11| Recruiter Real Data | Real jobs, applications, matching |
| 12   | Testing & Polish | Bug fixes, performance, UX |

---

## 🚀 GETTING STARTED

### Step 1: Clean Up (TODAY)
```bash
# Create feature branch
git checkout -b feature/remove-hardcoded-data

# Verify what needs to be removed
grep -r "mockStudentUser" src/
grep -r "defaultSkills" backend/
grep -r "alex@skilltwin.demo" backend/
```

### Step 2: Implement Auth (This Week)
```bash
cd backend
npm install jsonwebtoken bcryptjs
```

### Step 3: Resume Upload (Next Week)
```bash
cd backend
npm install multer pdf-parse mammoth
```

---

## 📝 NOTES

- **Keep Gemini Service**: Already good for roadmap/simulation generation
- **Keep Database Models**: User, Skill, Activity models are solid
- **Keep UI Components**: All React components are production-ready
- **Replace**: All mock data, default values, demo user creation

---

## 🎓 LEARNING RESOURCES

- **JWT Auth**: https://jwt.io/introduction
- **Multer File Upload**: https://github.com/expressjs/multer
- **GitHub OAuth**: https://docs.github.com/en/apps/oauth-apps
- **Octokit (GitHub API)**: https://github.com/octokit/rest.js
- **Gemini AI**: https://ai.google.dev/docs

---

**Last Updated**: January 12, 2026
**Status**: Planning Phase → Ready to Start Development
