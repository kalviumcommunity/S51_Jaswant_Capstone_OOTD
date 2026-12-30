import { NextResponse } from 'next/server';
import { checkSameOrigin } from './csrfCore.js';

export { checkSameOrigin };

export function verifySameOrigin(request) {
  const result = checkSameOrigin({
    method: request?.method || 'GET',
    headers: request?.headers || {},
  });

  if (result.allowed) {
    return null;
  }

  return NextResponse.json(
    { success: false, error: 'Cross-site request blocked.' },
    { status: 403 }
  );
}
