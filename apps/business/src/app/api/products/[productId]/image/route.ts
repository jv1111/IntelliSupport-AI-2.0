import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import { BUSINESS_SESSION_COOKIE_NAME } from '@/lib/auth/session-cookie';

const GRAPHQL_API_URL =
  process.env.GRAPHQL_API_URL ?? 'http://localhost:3002/graphql';

const API_BASE_URL = (
  process.env.API_BASE_URL ?? GRAPHQL_API_URL.replace(/\/graphql\/?$/, '')
).replace(/\/$/, '');

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface RouteContext {
  params: Promise<{ productId: string }>;
}

async function getSessionToken() {
  const cookieStore = await cookies();
  return cookieStore.get(BUSINESS_SESSION_COOKIE_NAME)?.value;
}

async function forwardResponse(response: Response) {
  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    payload = { message: 'Unable to complete the product image request.' };
  }

  return NextResponse.json(payload, { status: response.status });
}

export async function POST(request: Request, { params }: RouteContext) {
  const sessionToken = await getSessionToken();

  if (!sessionToken) {
    return NextResponse.json(
      { message: 'Authentication required.' },
      { status: 401 },
    );
  }

  const { productId } = await params;

  if (!productId) {
    return NextResponse.json(
      { message: 'Product ID is required.' },
      { status: 400 },
    );
  }

  const formData = await request.formData();
  const file = formData.get('file');

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { message: 'A product image is required.' },
      { status: 400 },
    );
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return NextResponse.json(
      { message: 'Product images must not exceed 5 MB.' },
      { status: 413 },
    );
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return NextResponse.json(
      { message: 'Only JPG, PNG, and WEBP images are supported.' },
      { status: 400 },
    );
  }

  const uploadData = new FormData();
  uploadData.append('file', file, file.name);

  try {
    const response = await fetch(
      `${API_BASE_URL}/products/${encodeURIComponent(productId)}/image`,
      {
        method: 'POST',
        headers: {
          Cookie: `${BUSINESS_SESSION_COOKIE_NAME}=${sessionToken}`,
        },
        body: uploadData,
        cache: 'no-store',
      },
    );

    return forwardResponse(response);
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to the product image service.' },
      { status: 502 },
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const sessionToken = await getSessionToken();

  if (!sessionToken) {
    return NextResponse.json(
      { message: 'Authentication required.' },
      { status: 401 },
    );
  }

  const { productId } = await params;

  if (!productId) {
    return NextResponse.json(
      { message: 'Product ID is required.' },
      { status: 400 },
    );
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/products/${encodeURIComponent(productId)}/image`,
      {
        method: 'DELETE',
        headers: {
          Cookie: `${BUSINESS_SESSION_COOKIE_NAME}=${sessionToken}`,
        },
        cache: 'no-store',
      },
    );

    return forwardResponse(response);
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to the product image service.' },
      { status: 502 },
    );
  }
}
