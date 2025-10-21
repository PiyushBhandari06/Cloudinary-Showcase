import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server';

// This defines all pages that anyone can access, even if not logged in.
const isPublicRoute = createRouteMatcher([
  "/sign-in",
  "/sign-up",
  "/",             //logged-out landing page
]);
// "/home",         //logged-in landing page 

// This defines any API endpoints that should be accessible without logging in.
const isPublicApiRoute = createRouteMatcher([
  "/api/videos",      // sample videos list endpoint
]);

export default clerkMiddleware(async (auth, req) => {               // This line wraps your middleware logic inside Clerk’s helper.
  // It gives you:
  //    auth: a function you can call to check who’s logged in.
  //    req: the incoming request object (contains the URL, headers, etc.).

  const {userId} = await auth();                                    // If the user is logged in, Clerk sets this to their unique ID. If not logged in, it’s undefined.
  const currentUrl = new URL(req.url);                              // Creates a full URL object from the incoming request (so we can read the pathname easily).           

  // If the user is logged in :
  // and tries to visit a public page/route (like /sign-in, /sign-up, /) → redirect them to /home (their logged-in dashboard).
  if (userId && isPublicRoute(req)) {
    if (currentUrl.pathname !== '/home') {
      // This inner check ensure we don’t redirect if the user is already on /home — avoiding self-redirect loops.
      return NextResponse.redirect(new URL('/home', req.url));
    }
  }

  // If the user is not logged in :
  // and tries to visit a non-public page/route & non-public API page/route (like /home, /api/videos) → redirect them to /sign-in.
  if (!userId && !isPublicRoute(req) && !isPublicApiRoute(req)){
    if (!currentUrl.pathname.startsWith('/sign-in') && !currentUrl.pathname.startsWith('/sign-up')) {
      // These inner checks ensures we don’t redirect if the user is already on /sign-in (or /sign-up) — again avoiding self-redirect loops.
      return NextResponse.redirect(new URL('/sign-in', req.url));
    }
  }

  return NextResponse.next();
  // This means “let the request continue normally to the requested page”. It’s used when none of the redirect conditions above were triggered.
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}