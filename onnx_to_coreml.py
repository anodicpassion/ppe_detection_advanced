import coremltools as ct
import onnx

# Load the ONNX model
onnx_model = onnx.load("best.onnx")

# Convert to Core ML
coreml_model = ct.convert(
    onnx_model,
    source="onnx",
    inputs=[ct.ImageType(name="images", scale=1/255.0)]
)

# Save the Core ML model
coreml_model.save("best.mlmodel")
print("Core ML model saved as best.mlmodel")