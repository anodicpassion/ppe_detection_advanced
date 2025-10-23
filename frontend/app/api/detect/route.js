import { NextResponse } from 'next/server';

export async function GET() {
  // Example detection payload structure
  const sample = {
    timestamp: Date.now(),
    frame: 123,
    detections: [
      { id: 1, class: 'Person', bbox: [100, 120, 250, 420], confidence: 0.98 },
      { id: 2, class: 'Hardhat', bbox: [140, 130, 200, 180], confidence: 0.92 },
      { id: 3, class: 'Safety Vest', bbox: [120, 220, 230, 360], confidence: 0.88 },
      { id: 4, class: 'Gloves', bbox: [160, 360, 190, 390], confidence: 0.80 },
      { id: 5, class: 'Mask', bbox: [150, 160, 190, 190], confidence: 0.70 },
    ],
    summary: {
      total_persons: 3,
      safe_persons: 2,
      unsafe_persons: 1,
      helmet_safe: 2,
      helmet_unsafe: 1,
      vest_safe: 2,
      vest_unsafe: 1,
      mask_safe: 1,
      mask_unsafe: 2,
      gloves_present: 1,
      gloves_missing: 2,
      fps: 17.5,
    },
    violations: [
      { person_id: 7, type: 'No Hardhat', confidence: 0.85 },
    ],
  };
  return NextResponse.json(sample);
}

