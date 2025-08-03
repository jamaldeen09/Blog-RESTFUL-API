import { Request, Response } from "express"
import { IUser } from "../models/User.js";
import { hashSync } from "bcrypt";
import { fallBackValidationPayloadReturner } from "../utils/helpers.js";
import { Types } from "mongoose";

interface ConfiguredResponse {
    success: boolean;
    msg: string;
    data?: unknown
}
  
export interface AccessTokenPayload {
    userId: string
}

export interface ConfiguredRequest extends Request {
    data: unknown,
    accessTokenPayload: AccessTokenPayload,
    image: string;
}

export interface ValidationReturnType {
    msg: string;
    isValid: boolean;
    errors: string[],
}



export type ResponseType = Response<ConfiguredResponse>
export type AsyncReturnType = Promise<ResponseType>



export class UserClass implements IUser {
    private _password: string;
    private _role: string;
    private _likedPosts: Types.ObjectId[]

    constructor  (
        public username: string,
        public email: string,
        public password: string,
        public role: "user" | "admin" = "user",
        public avatar: string = "https://img.freepik.com/premium-vector/default-avatar-profile-icon-social-media-user-image-gray-avatar-icon-blank-profile-silhouette-vector-illustration_561158-3407.jpg",
        public likedPosts: Types.ObjectId[] = []
    ){
        this._password = hashSync(password, 12);
        this._role = role
        this._likedPosts = likedPosts
    }

    validateDetails (): ValidationReturnType {
        let errors: string[] = []
        const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
        const roleValidator: boolean = this.role === "user" || this.role === "admin"


        if (!this.username || typeof this.username !== "string") {
            errors.push("- Username must be provided \n - Username must be a string");
            return fallBackValidationPayloadReturner(false, errors)
        }
        if (!this.email || !emailRegex.test(this.email)) {
            errors.push("- Email address must be provided \n - Invalid email address")
            return fallBackValidationPayloadReturner(false, errors)
        }
        if (!this.password || this.password.length < 5) {
            errors.push("- Password must be provided \n - Password must be at least 5 characters");
            return fallBackValidationPayloadReturner(false, errors)
        }
        if (!roleValidator) {
            errors.push("- Role must eiter be user or an admin")
            return fallBackValidationPayloadReturner(false, errors)
        }

        return fallBackValidationPayloadReturner(true, [])
    }

    static validateRole (role: "user" | "admin"): boolean {
        const roleValidator: boolean = role === "user" || role === "admin"
        if (!roleValidator)
            return false

        return true
    } 

    get usersRole () { return this._role }
    get usersPassword () { return this._password }
    get usersLikedPosts () { return this._likedPosts }
}