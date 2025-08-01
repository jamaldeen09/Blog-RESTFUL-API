import mongoose, { Types, Document, Schema, Model } from "mongoose";

export interface ITask {
  title: string;
  description: string;
  status: string;
  assignedTo: Types.ObjectId;
  project: Types.ObjectId;
}

interface ITaskInstanceMethods {
  updateStatus(
    status: "todo" | "in-progress" | "done"
  ): Promise<{ isUpdated: boolean }>;
}

export type TaskDocument = Document & ITask & ITaskInstanceMethods;
type TaskModel = Model<ITask, {}, ITaskInstanceMethods>;
export type TaskQueryType = TaskDocument | null;

const taskSchema = new Schema<ITask, TaskModel, ITaskInstanceMethods>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  status: {
    type: String,
    enum: ["todo", "in-progress", "done"],
    default: "todo",
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
  },
});

taskSchema.methods.updateStatus = async function (
  this: TaskDocument,
  status: "todo" | "in-progress" | "done"
): Promise<{ isUpdated: boolean }> {
  const validStatuses: string[] = ["todo", "in-progress", "done"];
  if (!validStatuses.includes(status)) return { isUpdated: false };

  this.status = status;
  try {
    await this.save();
    return { isUpdated: true };
  } catch (err) {
    console.error("Error updating task status:", err);
    return { isUpdated: false };
  }
};
export const Task = mongoose.model<ITask, TaskModel>("Task", taskSchema);
