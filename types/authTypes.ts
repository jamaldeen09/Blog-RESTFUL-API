import { IUser } from '../models/User';
import { Request, Response } from "express";
import { hashSync } from "bcrypt"
import { JwtPayload } from 'jsonwebtoken';
import { Types } from 'mongoose';

export interface ConfiguredResponse {
    success: boolean;
    msg: string;
    data?: unknown;
}

export interface PasswordResetTokenPayload extends JwtPayload {
    id: string;
}

export interface AccessTokenPayload extends JwtPayload {
    userId: string;
}

export interface ConfiguredRequest extends Request {
    data: unknown,
    passwordResetUser: PasswordResetTokenPayload,
    accessTokenUser: AccessTokenPayload
}

export type authReturnType = Promise<Response<ConfiguredResponse>>
export interface validatorReturnType { msg: string, isValid: boolean, errors: string[] | null }
export interface LoginDetailsType {
    email: string;
    password: string;
}

export class UserClass implements IUser {
    public fullName: string;
    private _password: string;
    private _projects: Types.ObjectId[]

    constructor (
        public firstname: string,
        public lastname: string,
        public email: string,
        public password: string,
        public projects: Types.ObjectId[]
    ) {
        this.fullName = `${firstname} ${lastname}`
        this._password = hashSync(password, 12)
        this._projects = projects
    }

    fallbackValidator (): validatorReturnType  {
        let errors: string[] = []
        const emailRegex: RegExp = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

        if ((!this.firstname || !this.lastname) || (typeof this.firstname !== "string" || typeof this.lastname !== "string")) {
            errors.push("- firstname and lastname must be provided \n - firstname and lastname must be of the string data type")
            return { msg: "Validation Error occured", isValid: false, errors }
        }
        if (!this.email || !emailRegex.test(this.email)) {
            errors.push("- An email address must be provided \n - Invalid email address")
            return { msg: "Validation Error occured", isValid: false, errors }
        }
        if (!this.password || this.password.length < 5 ) {
            errors.push("- A password must be provided \n - Password must be at least 5 characters")
            return { msg: "Validation Error occured", isValid: false, errors }
        }

        errors = []
        return { msg: "Validation successfull", isValid: true, errors: null }
    }

    get usersPassword () { return this._password }
    get usersProjects () { return this._projects }
}
