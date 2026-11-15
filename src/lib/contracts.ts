import type { Tool } from './catalogue'
import type { Context, Finding } from './rubric'
export type Role='teacher'|'reviewer'|'moderator'
export type Actor={id:string;name:string;role:Role}
export type Source={reference:string;kind:string;excerpt:string;at:string;scope:string}
export type Revision={at:string;findings:Finding[];note:string;sources:Source[];limits:string[];stages:Record<string,number>;version:string;engine:string}
export type RunStatus='queued'|'running'|'preliminary'|'complete'|'failed'
export type Report={id:string;tool:Tool;context:Context;files:{id:string;name:string}[];revisions:Revision[];status:RunStatus;created:string;error:string}
export type Submission={reportId:string;slug:string;tool:Tool;status:'Pending'|'Approved'|'Declined';reason:string}
export type Snapshot={user:Actor|null;tools:Tool[];reports:Report[];submissions:Submission[];local:boolean}
