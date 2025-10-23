import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    console.log('Upload API route called');
    
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:5500';
    console.log('Backend URL:', backendUrl);
    
    const incoming = await request.formData();
    const file = incoming.get('file');
    
    if (!file) {
      console.error('No file provided in request');
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }
    
    console.log('File received:', {
      name: file.name,
      type: file.type,
      size: file.size
    });
    
    const forward = new FormData();
    forward.append('file', file, file.name || 'upload.mp4');
    
    console.log('Forwarding to backend:', `${backendUrl}/upload`);
    
    const res = await fetch(`${backendUrl}/upload`, { 
      method: 'POST', 
      body: forward,
      timeout: 30000
    });
    
    console.log('Backend response status:', res.status);
    
    if (!res.ok) {
      const errorText = await res.text();
      console.error('Backend error response:', errorText);
      return NextResponse.json({ 
        success: false, 
        error: `Backend error: ${res.status} - ${errorText}` 
      }, { status: res.status });
    }
    
    const data = await res.json().catch(() => ({ 
      success: false, 
      error: 'Invalid JSON from backend' 
    }));
    
    console.log('Backend response data:', data);
    return NextResponse.json(data, { status: res.status });
    
  } catch (err) {
    console.error('Proxy upload error:', err);
    return NextResponse.json({ 
      success: false, 
      error: `Proxy upload failed: ${err.message}` 
    }, { status: 500 });
  }
}

