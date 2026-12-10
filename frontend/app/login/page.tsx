"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { dummyLogin, DUMMY_CREDENTIALS } from '@/lib/dummyAuth';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (dummyLogin(email, password)) {
      setError(null);
      router.replace('/dashboard');
    } else {
      setError('That email and password do not match an account.');
    }
  };

  const inputClass = 'w-full border border-[#767676] rounded px-3 py-2 text-base bg-white';

  return (
    <div className="min-h-screen bg-[#f4f3f3] flex items-center justify-center px-4 py-10 text-[#393939]">
      <div className="w-full max-w-[420px] bg-white border border-[#c9c9c9] rounded-xl p-8 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-wider text-[#4e4e4e]">Rep coach admin</p>
        <h1 className="font-light text-[#2d327d] text-3xl mt-2">Sign in</h1>
        <p className="text-sm text-[#5a5a5a] mt-2">
          Dummy sign-in for the prototype. Real accounts are not set up yet.
        </p>

        <form onSubmit={submit} className="flex flex-col gap-4 mt-6">
          <div>
            <label htmlFor="loginEmail" className="block font-medium text-sm mb-1">Email</label>
            <input
              id="loginEmail"
              type="email"
              autoComplete="username"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="loginPassword" className="block font-medium text-sm mb-1">Password</label>
            <input
              id="loginPassword"
              type="password"
              autoComplete="current-password"
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p role="alert" className="text-sm text-[#9b1c1c]">{error}</p>}
          <Button type="submit">Sign in</Button>
        </form>

        <p className="text-xs text-[#5a5a5a] mt-6">
          Demo account: {DUMMY_CREDENTIALS.email} / {DUMMY_CREDENTIALS.password}
        </p>
      </div>
    </div>
  );
}
