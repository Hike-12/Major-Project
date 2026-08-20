"use client";

import React from "react";
import { IconUser, IconEye, IconEyeOff } from "@tabler/icons-react";

interface StepAccountProps {
  authUser: { email?: string } | null;
  fullName: string;
  setFullName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  showPassword: boolean;
  setShowPassword: (v: boolean) => void;
}

export function StepAccount({
  authUser,
  fullName,
  setFullName,
  email,
  setEmail,
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  showPassword,
  setShowPassword,
}: StepAccountProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          {authUser ? "Your Account" : "Create your NGO Admin account"}
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          {authUser
            ? "You are currently signed in. You will become the primary NGO Admin for this organization."
            : "As the registrant, you will receive full administrative control over this NGO."}
        </p>
      </div>

      {authUser ? (
        <div className="rounded-md border border-border/80 bg-muted/30 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary font-bold">
              <IconUser size={20} />
            </div>
            <div>
              <span className="text-xs font-semibold text-primary block uppercase">
                Signed In As
              </span>
              <span className="text-sm font-medium text-foreground">
                {authUser.email}
              </span>
            </div>
          </div>
          <span className="text-xs text-muted-foreground bg-card px-2.5 py-1 rounded border border-border">
            Active User
          </span>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="fullName"
              className="font-heading text-sm font-medium text-foreground"
            >
              Your full name
            </label>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Priya Sharma"
              className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="email"
              className="font-heading text-sm font-medium text-foreground"
            >
              Your email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="priya@organization.org"
              className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="password"
                className="font-heading text-sm font-medium text-foreground"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-md border border-border bg-card pl-3.5 pr-10 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="confirmPassword"
                className="font-heading text-sm font-medium text-foreground"
              >
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
