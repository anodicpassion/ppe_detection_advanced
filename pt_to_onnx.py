from ultralytics import YOLO

# Load your YOLOv8 model
model = YOLO("best.pt")

# Export to ONNX
model.export(format="onnx", dynamic=True, simplify=True)
print("ONNX model exported as best.onnx")