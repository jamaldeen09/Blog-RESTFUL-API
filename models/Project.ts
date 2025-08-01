import mongoose, { Document, Model, Schema, Types } from "mongoose"
import { Task, TaskDocument } from "./Task.js";

export interface IProject {
    title: string;
    description: string;
    owner: Types.ObjectId;
    members: Types.ObjectId[];
    tasks: Types.ObjectId[];
}

type ProjectDocument = IProject & Document
export type ProjectQueryType = ProjectDocument | null

interface IProjectInstanceMethods {
    getAllTasks(): Promise<TaskDocument[]>
}

type ProjectModel = Model<ProjectDocument, {}, IProjectInstanceMethods>

  
const projectSchema = new Schema<IProject, ProjectModel, IProjectInstanceMethods>({
    title: { type: String, required: true },
    description: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: {
        type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        default: [],
    },
    tasks: {
        type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Task" }],
        default: [],
    }
})

projectSchema.methods.getAllTasks = async function (this: ProjectDocument): Promise<TaskDocument[]> {
    const tasks: TaskDocument[] = await Task.find({ project: this._id })
    return tasks
}

export const Project = mongoose.model<IProject, ProjectModel>("Project", projectSchema) 