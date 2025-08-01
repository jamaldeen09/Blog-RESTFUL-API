import { Types } from "mongoose";
import { ITask } from "../models/Task";
import { validatorReturnType } from "./authTypes";


export class TaskClass implements ITask {
    constructor (
        public title: string,
        public description: string,
        public status: string = "todo",
        public assignedTo: Types.ObjectId,
        public project: Types.ObjectId
    ){
        this.title = title;
        this.description = description;
        this.status = status;
        this.assignedTo = assignedTo;
        this.project = project
    }

    validateFields (): validatorReturnType {
        let errors: string[] = []
        if ((!this.title || !this.description) || (typeof this.title !== "string" || typeof this.description !== "string")) {
            errors.push("- title and description must be provided \n - title and description must be of the string data type")
            return { msg: "Validation Error", isValid: false, errors }
        }

        errors = []
        return { msg: "", isValid: true, errors: null }
    }   

}