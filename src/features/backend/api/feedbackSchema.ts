import {z} from "zod";

const publicFeedbackItemSchema = z.object({
    id: z.number(),
    userId: z.string(),
    type: z.string(),
    feature: z.string(),
    content: z.string(),
    status: z.string(),
    adminNote: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

const myFeedbackItemSchema = publicFeedbackItemSchema.omit({userId: true});

const feedbackItemSchema=publicFeedbackItemSchema.extend({
    userId:z.string(),
    contactType:z.string(),
    contact:z.string(),
    deviceModel:z.string(),
    appVersion:z.string(),
})

export function washPublicFeedbackList(rawList:unknown):PublicFeedbackItemVM[]{
    if(!Array.isArray(rawList))return [];
    const out:PublicFeedbackItemVM[]=[];
    for(const raw of rawList){
        const result=publicFeedbackItemSchema.safeParse(raw);
        if(result.success)out.push(result.data);
    }
    return out;
}

export function washMyFeedbackList(rawList: unknown): MyFeedbackItemVM[] {
    if (!Array.isArray(rawList)) return [];
    const out: MyFeedbackItemVM[] = [];
    for (const raw of rawList) {
        const result = myFeedbackItemSchema.safeParse(raw);
        if (result.success) out.push(result.data);
    }
    return out;
}

export function washFeedbackItem(raw: unknown): FeedbackItemVM | null {
    const result = feedbackItemSchema.safeParse(raw);
    if (!result.success) return null;
    return result.data;
}

export function washFeedbackList(rawList: unknown): FeedbackItemVM[] {
    if (!Array.isArray(rawList)) return [];
    const out: FeedbackItemVM[] = [];
    for (const raw of rawList) {
        const item = washFeedbackItem(raw);
        if (item) out.push(item);
    }
    return out;
}

export type FeedbackItemVM = z.infer<typeof feedbackItemSchema>;
export type PublicFeedbackItemVM = z.infer<typeof publicFeedbackItemSchema>;
export type MyFeedbackItemVM = z.infer<typeof myFeedbackItemSchema>;
