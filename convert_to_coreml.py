#!/usr/bin/env python3
"""
Convert YOLOv8 PyTorch model to CoreML format for optimized inference on Mac
Usage: python convert_to_coreml.py --model best.pt --img-size 640
"""

import argparse
import os
import sys
from pathlib import Path

def convert_yolo_to_coreml(model_path, img_size=640, half=False):
    """Convert YOLO model to CoreML format"""
    
    # Check if running on macOS
    import platform
    if platform.system() != 'Darwin':
        print("❌ CoreML conversion is only supported on macOS")
        return False
    
    try:
        # Import required libraries
        from ultralytics import YOLO
        import coremltools as ct
        import torch
        print("✅ Required libraries loaded")
        
        # Load YOLO model
        print(f"📦 Loading model: {model_path}")
        model = YOLO(model_path)
        
        # Export to CoreML
        output_path = model_path.replace('.pt', '.mlpackage')
        print(f"🔄 Converting to CoreML: {output_path}")
        
        # Export with CoreML format
        success = model.export(
            format='coreml',
            imgsz=img_size,
            half=half,
            nms=True,  # Include NMS in the model
        )
        
        if success:
            print(f"✅ CoreML model saved: {output_path}")
            
            # Verify the converted model
            try:
                coreml_model = ct.models.MLModel(output_path)
                print("✅ CoreML model verification successful")
                
                # Print model info
                print(f"📋 Model Info:")
                print(f"   - Input: {coreml_model.input_description}")
                print(f"   - Output: {coreml_model.output_description}")
                
                return True
            except Exception as e:
                print(f"❌ CoreML model verification failed: {e}")
                return False
        else:
            print("❌ CoreML conversion failed")
            return False
            
    except ImportError as e:
        print(f"❌ Missing required libraries: {e}")
        print("Install with: pip install ultralytics coremltools")
        return False
    except Exception as e:
        print(f"❌ Conversion error: {e}")
        return False

def main():
    parser = argparse.ArgumentParser(description='Convert YOLO model to CoreML')
    parser.add_argument('--model', type=str, default='best.pt', 
                       help='Path to YOLO model (.pt file)')
    parser.add_argument('--img-size', type=int, default=640,
                       help='Input image size (default: 640)')
    parser.add_argument('--half', action='store_true',
                       help='Use FP16 half precision')
    
    args = parser.parse_args()
    
    # Check if model file exists
    if not os.path.exists(args.model):
        print(f"❌ Model file not found: {args.model}")
        sys.exit(1)
    
    print("🚀 Starting YOLO to CoreML conversion...")
    print(f"   - Model: {args.model}")
    print(f"   - Image size: {args.img_size}")
    print(f"   - Half precision: {args.half}")
    
    success = convert_yolo_to_coreml(
        model_path=args.model,
        img_size=args.img_size,
        half=args.half
    )
    
    if success:
        print("🎉 Conversion completed successfully!")
        print("You can now use the CoreML model in your application")
    else:
        print("💥 Conversion failed!")
        sys.exit(1)

if __name__ == '__main__':
    main()