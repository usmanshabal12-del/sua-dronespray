import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import { signToken, attachAuthCookie, resolveUserRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const OAUTH_STATE_COOKIE = 'sua_oauth_state';

function getAppBaseUrl(request) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return new URL(request.url).origin.replace(/\/+$/, '');
}

function clearStateCookie(response) {
  response.cookies.set(OAUTH_STATE_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}

function safeEqual(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function GET(request) {
  const baseUrl = getAppBaseUrl(request);
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const oauthError = url.searchParams.get('error');

  if (oauthError) {
    return clearStateCookie(
      NextResponse.redirect(`${baseUrl}/login?error=google_cancelled`)
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return clearStateCookie(
      NextResponse.redirect(`${baseUrl}/login?error=google_not_configured`)
    );
  }

  const cookieStore = await Promise.resolve(cookies());
  const storedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !storedState || !safeEqual(state, storedState)) {
    return clearStateCookie(
      NextResponse.redirect(`${baseUrl}/login?error=google_state_mismatch`)
    );
  }

  try {
    const redirectUri = `${baseUrl}/api/auth/google/callback`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenRes.ok) {
      console.error('Google token exchange failed:', tokenRes.status);
      return clearStateCookie(
        NextResponse.redirect(`${baseUrl}/login?error=google_token_failed`)
      );
    }

    const tokenData = await tokenRes.json();
    if (!tokenData?.access_token) {
      return clearStateCookie(
        NextResponse.redirect(`${baseUrl}/login?error=google_token_failed`)
      );
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!profileRes.ok) {
      console.error('Google userinfo fetch failed:', profileRes.status);
      return clearStateCookie(
        NextResponse.redirect(`${baseUrl}/login?error=google_profile_failed`)
      );
    }

    const profile = await profileRes.json();
    const email = String(profile?.email || '').trim().toLowerCase();
    const googleId = String(profile?.sub || '').trim();
    const displayName = String(profile?.name || email.split('@')[0] || 'SUA Operator')
      .trim()
      .slice(0, 100);

    if (!email || !googleId) {
      return clearStateCookie(
        NextResponse.redirect(`${baseUrl}/login?error=google_email_missing`)
      );
    }

    await connectDB();

    let user = await User.findOne({ email });
    let role;

    if (user) {
      role = resolveUserRole(email, user.role);
      let modified = false;
      if (!user.googleId) {
        user.googleId = googleId;
        modified = true;
      }
      if (user.role !== role) {
        user.role = role;
        modified = true;
      }
      if (modified) {
        await user.save();
      }
    } else {
      role = resolveUserRole(email, 'user');
      const firstName = displayName.split(/\s+/)[0] || 'My';
      user = await User.create({
        name: displayName,
        email,
        googleId,
        authProvider: 'google',
        farmName: `${firstName}'s Drone Spray Farm`,
        role,
      });
    }

    const token = await signToken({
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
      role,
    });

    const response = NextResponse.redirect(`${baseUrl}/dashboard`);
    attachAuthCookie(response, token);
    return clearStateCookie(response);
  } catch (error) {
    console.error('Google OAuth callback error:', error);
    return clearStateCookie(
      NextResponse.redirect(`${baseUrl}/login?error=google_auth_failed`)
    );
  }
}
