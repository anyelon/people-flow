import { NextRequest, NextResponse } from 'next/server';
import type { ApiResponse } from '@my-workspace/shared';
import { HTTP_STATUS } from '@my-workspace/shared';

type HelloResponse = ApiResponse<{ greeting: string }>;

export async function GET(_request: NextRequest): Promise<NextResponse<HelloResponse>> {
  try {
    const data: HelloResponse = {
      data: {
        greeting: 'Hello, from API!',
      },
      message: 'Success',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(data, { status: HTTP_STATUS.OK });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      {
        data: { greeting: '' },
        message: 'Internal server error',
        timestamp: new Date().toISOString(),
        error: errorMessage,
      },
      { status: HTTP_STATUS.INTERNAL_SERVER_ERROR }
    );
  }
}
