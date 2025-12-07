const API_BASE_URL = "http://localhost:3000/api";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  _count: {
    users: number;
  };
}

export interface UserWithOrg {
  id: string;
  email: string;
  name: string;
  orgId: string;
  role: string;
  image?: string;
  organization?: Organization;
}

export async function getOrganizations(): Promise<Organization[]> {
  const response = await fetch(`${API_BASE_URL}/organizations`);
  if (!response.ok) {
    throw new Error("Failed to fetch organizations");
  }
  const result = await response.json();
  return result.data || result;
}

export async function getOrganizationBySlug(
  slug: string
): Promise<Organization> {
  const response = await fetch(`${API_BASE_URL}/organizations/by-slug/${slug}`);
  if (!response.ok) {
    throw new Error("Organization not found");
  }
  const result = await response.json();
  return result.data || result;
}

export async function getOrganizationById(id: string): Promise<Organization> {
  const response = await fetch(`${API_BASE_URL}/organizations/${id}`);
  if (!response.ok) {
    throw new Error("Organization not found");
  }
  const result = await response.json();
  return result.data || result;
}
