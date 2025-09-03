import mongoose from "mongoose";

const jsonDocSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    data: { type: Object, required: true }, // Armazena JSON arbitrário
  },
  { timestamps: true }
);

export default mongoose.model("JsonDoc", jsonDocSchema);
