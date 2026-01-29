import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.model.js';
import { JWT_SECRET } from '../middleware/auth.js';
import { validate, registerSchema, loginSchema } from '../middleware/validation.js';

const router = express.Router();

/**
 * POST /api/auth/register
 * Register a new user account
 */
router.post('/register', validate(registerSchema), async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || 'student',
      avatar: name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2)
    });

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user._id,
        email: user.email,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Return user data without password
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      onboarding: user.onboarding,
      readinessScore: user.readinessScore,
      riskLevel: user.riskLevel,
      totalLearningHours: user.totalLearningHours,
      streak: user.streak,
      githubVerified: user.githubVerified,
      leetcodeVerified: user.leetcodeVerified
    };

    res.status(201).json({
      user: userResponse,
      token
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

/**
 * POST /api/auth/login
 * Login with email and password
 */
router.post('/login', validate(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user and include password field
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Update last login timestamp
    await User.findByIdAndUpdate(user._id, {
      lastLoginAt: new Date()
    });

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user._id,
        email: user.email,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Return user data without password
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      onboarding: user.onboarding,
      readinessScore: user.readinessScore,
      riskLevel: user.riskLevel,
      totalLearningHours: user.totalLearningHours,
      streak: user.streak,
      resumeAnalyzed: user.resumeAnalyzed,
      githubUsername: user.githubUsername,
      githubVerified: user.githubVerified,
      githubStats: user.githubStats,
      leetcodeUsername: user.leetcodeUsername,
      leetcodeVerified: user.leetcodeVerified,
      leetcodeStats: user.leetcodeStats
    };

    res.json({
      user: userResponse,
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

/**
 * GET /api/auth/verify
 * Verify JWT token and return user data
 */
router.get('/verify', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);

    // Get user data
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Return user data
    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      onboarding: user.onboarding,
      readinessScore: user.readinessScore,
      riskLevel: user.riskLevel,
      totalLearningHours: user.totalLearningHours,
      streak: user.streak,
      resumeAnalyzed: user.resumeAnalyzed,
      githubUsername: user.githubUsername,
      githubVerified: user.githubVerified,
      githubStats: user.githubStats,
      leetcodeUsername: user.leetcodeUsername,
      leetcodeVerified: user.leetcodeVerified,
      leetcodeStats: user.leetcodeStats
    };

    res.json({
      user: userResponse,
      token
    });

  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    console.error('Token verification error:', error);
    res.status(500).json({ error: 'Verification failed' });
  }
});

const getRequestBaseUrl = (req) => {
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(protoHeader) ? protoHeader[0] : (protoHeader || req.protocol || 'http');

  const hostHeader = req.headers['x-forwarded-host'];
  const host = Array.isArray(hostHeader) ? hostHeader[0] : (hostHeader || req.headers.host);

  return `${proto}://${host}`;
};

const firstEnvUrl = (key) => {
  const raw = process.env[key];
  if (!raw) return null;
  const first = raw.split(',').map(s => s.trim()).filter(Boolean)[0];
  return first || null;
};

const getOAuthCallbackUrl = (req, provider) => {
  if (provider === 'google') {
    return firstEnvUrl('GOOGLE_CALLBACK_URL') || `${getRequestBaseUrl(req)}/api/auth/oauth/google/callback`;
  }
  if (provider === 'github') {
    return firstEnvUrl('GITHUB_CALLBACK_URL') || `${getRequestBaseUrl(req)}/api/auth/oauth/github/callback`;
  }
  throw new Error(`Unsupported provider: ${provider}`);
};

const getFrontendUrl = () => {
  const configured = process.env.FRONTEND_URL || 'http://localhost:5173';
  return configured.split(',').map(s => s.trim()).filter(Boolean)[0] || 'http://localhost:5173';
};

const safeRedirectPath = (value) => {
  if (typeof value !== 'string') return '/';
  if (!value.startsWith('/')) return '/';
  // Prevent protocol-relative or weird stuff
  if (value.startsWith('//')) return '/';
  return value;
};

const toInitials = (name) => {
  const cleaned = (name || '').trim();
  if (!cleaned) return 'ST';
  return cleaned
    .split(/\s+/)
    .filter(Boolean)
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
};

const createJwtForUser = (user) => {
  return jwt.sign(
    {
      userId: user._id,
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

const toUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  onboarding: user.onboarding,
  readinessScore: user.readinessScore,
  riskLevel: user.riskLevel,
  totalLearningHours: user.totalLearningHours,
  streak: user.streak,
  resumeAnalyzed: user.resumeAnalyzed,
  githubUsername: user.githubUsername,
  githubVerified: user.githubVerified,
  githubStats: user.githubStats,
  leetcodeUsername: user.leetcodeUsername,
  leetcodeVerified: user.leetcodeVerified,
  leetcodeStats: user.leetcodeStats
});

const redirectToFrontend = (res, { path, hashParams, queryParams }) => {
  const base = getFrontendUrl();
  const safePath = safeRedirectPath(path);

  const qp = new URLSearchParams(queryParams || {});
  const hp = new URLSearchParams(hashParams || {});

  const url = new URL(safePath, base);
  if ([...qp.keys()].length > 0) url.search = qp.toString();
  if ([...hp.keys()].length > 0) url.hash = hp.toString();
  return res.redirect(url.toString());
};

/**
 * GET /api/auth/oauth/google/start
 * Student-only: begin Google OAuth flow
 */
router.get('/oauth/google/start', async (req, res) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.status(500).json({ error: 'Google OAuth is not configured' });
    }

    const redirectUri = getOAuthCallbackUrl(req, 'google');
    const redirectPath = safeRedirectPath(req.query.redirect);
    const state = jwt.sign(
      {
        provider: 'google',
        role: 'student',
        redirect: redirectPath,
        nonce: crypto.randomBytes(16).toString('hex')
      },
      JWT_SECRET,
      { expiresIn: '10m' }
    );

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid email profile');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('prompt', 'select_account');
    authUrl.searchParams.set('include_granted_scopes', 'true');

    return res.redirect(authUrl.toString());
  } catch (error) {
    console.error('Google OAuth start error:', error);
    return res.status(500).json({ error: 'Failed to start Google OAuth' });
  }
});

/**
 * GET /api/auth/oauth/google/callback
 * Student-only: handle Google OAuth callback and redirect to frontend with JWT
 */
router.get('/oauth/google/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code || !state) {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'missing_code_or_state', provider: 'google' }
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(state, JWT_SECRET);
    } catch {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'invalid_state', provider: 'google' }
      });
    }

    if (decoded?.provider !== 'google' || decoded?.role !== 'student') {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'invalid_state', provider: 'google' }
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'not_configured', provider: 'google' }
      });
    }

    const redirectUri = getOAuthCallbackUrl(req, 'google');

    const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      })
    });

    const tokenData = await tokenResp.json();
    if (!tokenResp.ok) {
      console.error('Google token exchange failed:', tokenData);
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'token_exchange_failed', provider: 'google' }
      });
    }

    const idToken = tokenData.id_token;
    if (!idToken) {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'missing_id_token', provider: 'google' }
      });
    }

    const tokenInfoResp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    const tokenInfo = await tokenInfoResp.json();
    if (!tokenInfoResp.ok || tokenInfo.aud !== process.env.GOOGLE_CLIENT_ID) {
      console.error('Google id_token validation failed:', tokenInfo);
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'invalid_id_token', provider: 'google' }
      });
    }

    const email = String(tokenInfo.email || '').toLowerCase();
    const name = String(tokenInfo.name || '').trim() || email.split('@')[0];
    const picture = String(tokenInfo.picture || '');

    if (!email) {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'email_missing', provider: 'google' }
      });
    }

    let user = await User.findOne({ email });
    if (user && user.role === 'recruiter') {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'role_not_allowed', provider: 'google' }
      });
    }

    if (!user) {
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(randomPassword, salt);

      user = await User.create({
        name,
        email,
        password: hashedPassword,
        role: 'student',
        avatar: toInitials(name),
        oauth: {
          google: {
            id: String(tokenInfo.sub || ''),
            email,
            picture
          },
          github: { id: '', username: '' }
        }
      });
    } else {
      user.oauth = user.oauth || {};
      user.oauth.google = {
        id: String(tokenInfo.sub || user.oauth?.google?.id || ''),
        email,
        picture
      };
      await user.save();
    }

    const jwtToken = createJwtForUser(user);
    const redirectPath = safeRedirectPath(decoded.redirect);

    // Use hash to avoid token leaking via Referer headers
    return redirectToFrontend(res, {
      path: '/auth/callback',
      hashParams: { token: jwtToken, provider: 'google', redirect: redirectPath }
    });
  } catch (error) {
    console.error('Google OAuth callback error:', error);
    return redirectToFrontend(res, {
      path: '/login',
      queryParams: { oauth_error: 'callback_failed', provider: 'google' }
    });
  }
});

/**
 * GET /api/auth/oauth/github/start
 * Student-only: begin GitHub OAuth flow
 */
router.get('/oauth/github/start', async (req, res) => {
  try {
    if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
      return res.status(500).json({ error: 'GitHub OAuth is not configured' });
    }

    const redirectUri = getOAuthCallbackUrl(req, 'github');
    const redirectPath = safeRedirectPath(req.query.redirect);
    const state = jwt.sign(
      {
        provider: 'github',
        role: 'student',
        redirect: redirectPath,
        nonce: crypto.randomBytes(16).toString('hex')
      },
      JWT_SECRET,
      { expiresIn: '10m' }
    );

    const authUrl = new URL('https://github.com/login/oauth/authorize');
    authUrl.searchParams.set('client_id', process.env.GITHUB_CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('scope', 'read:user user:email');
    authUrl.searchParams.set('state', state);

    return res.redirect(authUrl.toString());
  } catch (error) {
    console.error('GitHub OAuth start error:', error);
    return res.status(500).json({ error: 'Failed to start GitHub OAuth' });
  }
});

/**
 * GET /api/auth/oauth/github/callback
 * Student-only: handle GitHub OAuth callback and redirect to frontend with JWT
 */
router.get('/oauth/github/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code || !state) {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'missing_code_or_state', provider: 'github' }
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(state, JWT_SECRET);
    } catch {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'invalid_state', provider: 'github' }
      });
    }

    if (decoded?.provider !== 'github' || decoded?.role !== 'student') {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'invalid_state', provider: 'github' }
      });
    }

    if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'not_configured', provider: 'github' }
      });
    }

    const redirectUri = getOAuthCallbackUrl(req, 'github');

    const accessTokenResp = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code: String(code),
        redirect_uri: redirectUri
      })
    });

    const accessTokenData = await accessTokenResp.json();
    if (!accessTokenResp.ok || !accessTokenData.access_token) {
      console.error('GitHub token exchange failed:', accessTokenData);
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'token_exchange_failed', provider: 'github' }
      });
    }

    const ghToken = accessTokenData.access_token;
    const userResp = await fetch('https://api.github.com/user', {
      headers: {
        'Authorization': `Bearer ${ghToken}`,
        'Accept': 'application/vnd.github+json'
      }
    });

    const ghUser = await userResp.json();
    if (!userResp.ok) {
      console.error('GitHub user fetch failed:', ghUser);
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'user_fetch_failed', provider: 'github' }
      });
    }

    let email = (ghUser.email || '').toLowerCase();
    if (!email) {
      const emailsResp = await fetch('https://api.github.com/user/emails', {
        headers: {
          'Authorization': `Bearer ${ghToken}`,
          'Accept': 'application/vnd.github+json'
        }
      });
      const emailsData = await emailsResp.json();
      if (emailsResp.ok && Array.isArray(emailsData)) {
        const primaryVerified = emailsData.find(e => e.primary && e.verified);
        const anyVerified = emailsData.find(e => e.verified);
        email = (primaryVerified?.email || anyVerified?.email || '').toLowerCase();
      }
    }

    if (!email) {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'email_missing', provider: 'github' }
      });
    }

    const name = String(ghUser.name || '').trim() || String(ghUser.login || '').trim() || email.split('@')[0];
    const ghId = String(ghUser.id || '');
    const ghLogin = String(ghUser.login || '');

    let user = await User.findOne({ email });
    if (user && user.role === 'recruiter') {
      return redirectToFrontend(res, {
        path: '/login',
        queryParams: { oauth_error: 'role_not_allowed', provider: 'github' }
      });
    }

    if (!user) {
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(randomPassword, salt);

      user = await User.create({
        name,
        email,
        password: hashedPassword,
        role: 'student',
        avatar: toInitials(name),
        oauth: {
          google: { id: '', email: '', picture: '' },
          github: {
            id: ghId,
            username: ghLogin
          }
        }
      });
    } else {
      user.oauth = user.oauth || {};
      user.oauth.github = {
        id: ghId || user.oauth?.github?.id || '',
        username: ghLogin || user.oauth?.github?.username || ''
      };
      await user.save();
    }

    const jwtToken = createJwtForUser(user);
    const redirectPath = safeRedirectPath(decoded.redirect);

    return redirectToFrontend(res, {
      path: '/auth/callback',
      hashParams: { token: jwtToken, provider: 'github', redirect: redirectPath }
    });
  } catch (error) {
    console.error('GitHub OAuth callback error:', error);
    return redirectToFrontend(res, {
      path: '/login',
      queryParams: { oauth_error: 'callback_failed', provider: 'github' }
    });
  }
});

export default router;
