import type { Metadata } from "next";

import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Sign in | PUCdesk",
};

function LeafCheckLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 16C4 28 12.5 36 24.5 36C36.5 36 44 26 44 4C30 4 21 9 17 17C14 14 9 12 4 16Z"
        fill="#9AE643"
      />
      <path
        d="M14.5 21.5L21 28L35 12"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;

  return (
    <main className="grid min-h-screen w-full bg-[#F9FAFA] lg:grid-cols-2">
      {/* Left Column: Brand + Login Form + Footer */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center gap-2.5">
          <LeafCheckLogo className="h-8 w-9" />
          <span className="text-xl font-bold tracking-tight text-[#111827]">PUCdesk</span>
        </div>

        <div className="mx-auto my-10 w-full max-w-[360px]">
          <div className="mb-7 space-y-1.5">
            <h1 className="text-[28px] font-bold tracking-tight text-[#111827] sm:text-[30px]">
              Welcome back
            </h1>
            <p className="text-[15px] text-[#525866]">Sign in to your testing centre</p>
          </div>
          <LoginForm redirectTo={redirect} />
        </div>

        <p className="text-xs text-[#6B7280]">&copy; 2026 PUCdesk</p>
      </div>

      {/* Right Column: Hero Card */}
      <div className="hidden p-4 lg:block">
        <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[24px] bg-[#0B463F] p-12 text-white">
          {/* Top-right decorative lime circles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 h-64 w-64 rounded-full bg-[#9AE643]/80"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-10 -right-24 h-64 w-64 rounded-full bg-[#7CCF35]/45"
          />

          {/* Bottom-left decorative lime circles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-12 h-64 w-64 rounded-full bg-[#9AE643]/85"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 left-20 h-64 w-64 rounded-full bg-[#53A83B]/45"
          />

          {/* Hero Copy */}
          <div className="relative z-10 mt-10 max-w-md space-y-4">
            <h2 className="text-[44px] leading-[1.1] font-bold tracking-tight xl:text-[50px]">
              Cleaner air
              <br />
              starts here.
            </h2>
            <p className="max-w-sm text-lg leading-relaxed text-white/85">
              Manage your pollution testing centre with ease.
            </p>
          </div>

          {/* Car + Clean Air Illustration */}
          <div className="relative z-10 mt-auto flex justify-end pt-8">
            <svg
              viewBox="0 0 460 220"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full max-w-[440px]"
              aria-hidden="true"
            >
              {/* Flowing air waves */}
              <path
                d="M15 92C95 70 155 130 275 118"
                stroke="url(#airGrad1)"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M40 132C125 112 180 150 275 132"
                stroke="url(#airGrad2)"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M75 170C155 152 205 162 275 144"
                stroke="url(#airGrad3)"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Ground line */}
              <line
                x1="150"
                y1="204"
                x2="455"
                y2="204"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Car front silhouette */}
              <path
                d="M276 88L306 42C312 33 322 28 334 28H455"
                stroke="#FFFFFF"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Side mirror */}
              <path
                d="M274 88H252C246 88 242 84 242 78C242 72 247 68 253 68H278"
                stroke="#FFFFFF"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Body & wheel */}
              <path
                d="M275 88C264 95 256 108 256 126V168C256 174 260 179 266 179H455"
                stroke="#FFFFFF"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M266 179V194C266 200 271 204 277 204H300C306 204 311 200 311 194V179"
                stroke="#FFFFFF"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Headlight */}
              <path
                d="M272 114L312 118C316 118 318 122 316 126L306 132C302 134 296 134 290 133L270 129C267 128 266 115 272 114Z"
                stroke="#FFFFFF"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              {/* Front grille */}
              <path
                d="M352 126C352 117 359 110 368 110H445V166H368C359 166 352 159 352 150V126Z"
                stroke="#FFFFFF"
                strokeWidth="4"
                strokeLinejoin="round"
              />

              {/* Leaf emblem inside grille */}
              <path
                d="M388 134C388 147 397 156 410 156C422 156 430 145 430 122C416 122 406 127 402 136C399 132 393 130 388 134Z"
                fill="#9AE643"
              />
              <path
                d="M399 140L406 147L421 130"
                stroke="#0B463F"
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <defs>
                <linearGradient
                  id="airGrad1"
                  x1="15"
                  y1="92"
                  x2="275"
                  y2="118"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#9AE643" stopOpacity="0.1" />
                  <stop offset="0.5" stopColor="#9AE643" stopOpacity="0.8" />
                  <stop offset="1" stopColor="#9AE643" stopOpacity="0.95" />
                </linearGradient>
                <linearGradient
                  id="airGrad2"
                  x1="40"
                  y1="132"
                  x2="275"
                  y2="132"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#9AE643" stopOpacity="0.08" />
                  <stop offset="0.5" stopColor="#9AE643" stopOpacity="0.65" />
                  <stop offset="1" stopColor="#9AE643" stopOpacity="0.9" />
                </linearGradient>
                <linearGradient
                  id="airGrad3"
                  x1="75"
                  y1="170"
                  x2="275"
                  y2="144"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#9AE643" stopOpacity="0.05" />
                  <stop offset="0.6" stopColor="#9AE643" stopOpacity="0.5" />
                  <stop offset="1" stopColor="#9AE643" stopOpacity="0.85" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>
      </div>
    </main>
  );
}
