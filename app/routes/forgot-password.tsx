import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import { forgetPasswordWithTenant } from "~/lib/auth-client";
import {
  getOrganizations,
  getOrganizationById,
  type Organization,
} from "~/lib/api";
import type { Route } from "./+types/forgot-password";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Forgot Password | Auth" },
    { name: "description", content: "Reset your password" },
  ];
}

export default function ForgotPassword() {
  const [searchParams] = useSearchParams();
  const orgId = searchParams.get("org");

  const [email, setEmail] = useState("");
  const [selectedOrg, setSelectedOrg] = useState<string>(orgId || "");
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentOrg, setCurrentOrg] = useState<Organization | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingOrgs, setIsLoadingOrgs] = useState(true);

  useEffect(() => {
    loadOrganizations();
  }, []);

  useEffect(() => {
    if (orgId) {
      loadCurrentOrg(orgId);
      setSelectedOrg(orgId);
    }
  }, [orgId]);

  const loadOrganizations = async () => {
    try {
      const orgs = await getOrganizations();
      setOrganizations(orgs);
    } catch (err) {
      console.error("Failed to load organizations:", err);
    } finally {
      setIsLoadingOrgs(false);
    }
  };

  const loadCurrentOrg = async (id: string) => {
    try {
      const org = await getOrganizationById(id);
      setCurrentOrg(org);
    } catch (err) {
      console.error("Failed to load organization:", err);
    }
  };

  const handleOrgChange = (id: string) => {
    setSelectedOrg(id);
    const org = organizations.find((o) => o.id === id);
    setCurrentOrg(org || null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (!selectedOrg) {
      setError("Please select an organization");
      return;
    }

    if (!email) {
      setError("Please enter your email address");
      return;
    }

    setIsLoading(true);

    try {
      // Include org in the redirect URL so the reset-password page knows which org to use
      const redirectUrl = `/reset-password?org=${selectedOrg}`;
      const result = await forgetPasswordWithTenant(
        selectedOrg,
        email,
        redirectUrl
      );

      if (result.error) {
        setError(
          result.error.message ||
            "Failed to send reset email. Please try again."
        );
      } else {
        setSuccess(true);
      }
    } catch (err: any) {
      setError(
        err.message || "An unexpected error occurred. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-8">
            <div className="text-center mb-8">
              <div className="mx-auto w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mb-4">
                <svg
                  className="w-8 h-8 text-green-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-white mb-2">
                Check Your Email
              </h1>
              <p className="text-gray-300">
                If an account exists for{" "}
                <span className="text-purple-400 font-medium">{email}</span>,
                you will receive a password reset link shortly.
              </p>
              <p className="text-gray-400 text-sm mt-4">
                <strong>Dev Mode:</strong> Check the server console for the
                reset link.
              </p>
            </div>
            <div className="space-y-4">
              <Link
                to={`/sign-in${selectedOrg ? `?org=${selectedOrg}` : ""}`}
                className="block w-full py-3 px-4 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors text-center"
              >
                Back to Sign In
              </Link>
              <button
                onClick={() => {
                  setSuccess(false);
                  setEmail("");
                }}
                className="block w-full py-3 px-4 bg-white/10 hover:bg-white/20 text-white font-medium rounded-lg transition-colors text-center"
              >
                Try Another Email
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20 p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">
              Forgot Password
            </h1>
            <p className="text-gray-300">
              Enter your email to receive a password reset link
            </p>
            {currentOrg && (
              <div className="mt-2 inline-flex items-center px-3 py-1 bg-purple-500/20 rounded-full">
                <span className="text-purple-300 text-sm">
                  Organization:{" "}
                  <span className="font-medium">{currentOrg.name}</span>
                </span>
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-lg">
              <p className="text-red-300 text-sm">{error}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Organization Selection */}
            <div>
              <label
                htmlFor="organization"
                className="block text-sm font-medium text-gray-200 mb-2"
              >
                Organization
              </label>
              {isLoadingOrgs ? (
                <div className="h-12 bg-white/5 rounded-lg animate-pulse"></div>
              ) : (
                <select
                  id="organization"
                  value={selectedOrg}
                  onChange={(e) => handleOrgChange(e.target.value)}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                >
                  <option value="" className="bg-slate-800">
                    Select an organization
                  </option>
                  {organizations.map((org) => (
                    <option
                      key={org.id}
                      value={org.id}
                      className="bg-slate-800"
                    >
                      {org.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-200 mb-2"
              >
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                required
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || isLoadingOrgs}
              className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-600/50 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Sending...
                </>
              ) : (
                "Send Reset Link"
              )}
            </button>
          </form>

          {/* Sign In Link */}
          <div className="mt-6 text-center">
            <p className="text-gray-300">
              Remember your password?{" "}
              <Link
                to={`/sign-in${selectedOrg ? `?org=${selectedOrg}` : ""}`}
                className="text-purple-400 hover:text-purple-300 font-medium transition-colors"
              >
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
