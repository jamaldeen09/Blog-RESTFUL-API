import { Types } from 'mongoose';
import { IProject } from '../models/Project';
import { validatorReturnType } from './authTypes';

export class ProjectClass implements IProject {
    private _tasks: Types.ObjectId[]

    constructor (
        public title: string,
        public description: string,
        public owner:  Types.ObjectId,
        public members:  Types.ObjectId[],
        public tasks:  Types.ObjectId[]
    ) {
        this._tasks = tasks
    }

    get projectsTasks () { return this._tasks }
    getMembers (): Types.ObjectId[] { return this.members }
    getOwner ():  Types.ObjectId { return this.owner }
    validateFields (): validatorReturnType {
        let errors: string[] = []
        if ((!this.title || !this.description) || (typeof this.title !== "string" || typeof this.description !== "string")) {
            errors.push("- title and description must be provided \n - title and description must be of the string data type")
            return { msg: "Validation Error", isValid: false, errors }
        }
        if (!Array.isArray(this.members) || !Array.isArray(this.tasks)) {
            errors.push("- members must be an array \n - tasks must be an array")
            return { msg: "Validation Error", isValid: false, errors }
        }
        errors = []
        return { msg: "", isValid: true, errors: null }
    }
}