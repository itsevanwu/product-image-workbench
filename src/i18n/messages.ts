import type { Locale } from "./locale";

// Keep the API and existing queue records readable across language switches.
// Unrecognized messages (including custom model feedback) stay verbatim.
const messages: Record<string, string> = {
  "请选择一张不为空、大小不超过 8 MB 的图片。":
    "Choose a non-empty image up to 8 MB.",
  "支持 JPG、PNG、WebP 格式，请重新选择。": "Choose a JPG, PNG or WebP file.",
  "项目暂时无法创建，请重新提交。":
    "Couldn’t create the project. Please submit it again.",
  "无法连接工作室，请检查网络后重试。": "Check your connection and try again.",
  "创建失败，请重试。": "Couldn’t create the project. Please try again.",
  "连接暂时中断，请重试。": "Connection lost. Please try again.",
  "连接中断，请重试。": "Connection lost. Please try again.",
  "请求未完成，请重试。": "The request didn’t finish. Please try again.",
  "暂时无法连接工作室，请重试。":
    "Couldn’t reach the studio. Please try again.",
  "这张图片是空文件，请重新选择。": "This file is empty. Choose another photo.",
  "请在工作台页面提交图片。": "Upload the photo from the studio.",
  "单张图片不能超过 8 MB。": "Each image must be 8 MB or smaller.",
  "请使用图片上传表单。": "Use the photo upload form.",
  "请选择要上传的图片。": "Choose a photo to upload.",
  "无法读取上传内容，请重新选图。":
    "Couldn’t read the upload. Choose another photo.",
  "请选择一张有效的图片。": "Choose a valid image.",
  "请选择静态 JPEG、PNG 或 WebP 图片。":
    "Choose a still JPEG, PNG or WebP image.",
  "图片无法读取或像素尺寸过大，请换一张图。":
    "This image is unreadable or too large. Try another photo.",
  "暂时无法校验修复说明，请重试。":
    "Couldn’t check your retouching instructions. Try again.",
  "请把修复说明限定在本次审核的可修范围内。":
    "Limit your edits to the issues flagged as fixable in this review.",
  "请填写有效的修复说明。": "Enter valid retouching instructions.",
  "本次修复与当前图片或标准不匹配，请重新审核原图。":
    "The photo or review rules have changed. Review the original again.",
  "修复服务未返回图片，请重试。":
    "No retouched image was returned. Please try again.",
  "修复图片无法送审，请重试或换图。":
    "Couldn’t submit the retouched image for review. Try again or change the photo.",
  "修复服务返回的图片格式有误，请重试。":
    "The retouched image has an invalid format. Please try again.",
  "这次审核的修复资格已失效，请重新审核原图。":
    "The retouching request expired. Review the original again.",
  "审核服务未返回完整意见，请重试或换图。":
    "The review was incomplete. Try again or use another photo.",
  "审核服务未返回完整意见，请重试。":
    "The review was incomplete. Please try again.",
  "生成服务未返回可用图片，请重试。":
    "No usable image was returned. Please try again.",
  "返回的图片规格与 Skill 不符，请重试。":
    "The image doesn’t match the template size. Please try again.",
  "终审服务未返回完整意见，请重新审核。":
    "The final review was incomplete. Run it again.",
  "暂时无法载入 Skill。": "Couldn’t load the studio guide.",
  "保存失败，请重试。": "Couldn’t save changes. Please try again.",
  "已保存，下次调用生效。": "Saved. The next request will use your changes.",
  "暂时无法保存，草稿已保留。": "Couldn’t save. Your draft is still here.",
  "暂时无法新增 Skill，草稿可保留后重试。":
    "Couldn’t add the template. Keep your draft and try again.",
  "暂时无法保存 Skill，草稿可保留后重试。":
    "Couldn’t save the instructions. Keep your draft and try again.",
  "当前请求来源不允许编辑 Skill。":
    "Open the studio to edit these instructions.",
  "无法读取 Skill 编辑内容。": "Couldn’t read the changes.",
  "Skill 内容过长。": "The instructions are too long.",
  "请填写有效的名称、用途、画幅和 Markdown。":
    "Check the name, description, size and Markdown.",
  "找不到这个 Skill。": "These instructions couldn’t be found.",
  "Markdown 须填写 1 到 20000 个字符。":
    "Enter between 1 and 20,000 characters of Markdown.",
  "这份文档已更新，请重新载入后再保存。":
    "This document has changed. Reload it before saving.",
  "找不到这个生成 Skill。": "Image template not found.",
  "已有同名生成 Skill，请使用其他名称。":
    "A template with this name already exists. Choose another name.",
  "找不到这个项目。": "Project not found.",
  "项目数据库尚未配置。": "The project database isn’t configured.",
  "暂时无法访问项目数据库，请检查连接和迁移后重试。":
    "Check the database connection and migrations, then try again.",
  "请在工作台页面操作。": "Please use the studio to make this change.",
  "请使用 JSON 提交操作。": "Submit the action as JSON.",
  "缺少项目操作。": "The project action is missing.",
  "项目操作内容过长。": "The project request is too long.",
  "项目操作格式有误。": "Invalid project request format.",
  "请选择有效的操作、用途和说明。":
    "Check your action, selected shots and instructions.",
  "项目名称最多支持 100 个字符。":
    "Project names can have up to 100 characters.",
  "项目名称须为 1 至 100 个字符。":
    "Use 1 to 100 characters for the project name.",
  "无法创建浏览器凭据。": "Couldn’t set up access for this browser.",
  "当前基准图不允许此操作，请刷新查看状态。":
    "This action is unavailable for the current photo. Refresh to check its status.",
  "请先完成基准图审核。": "Finish reviewing the reference photo first.",
  "所选用途中有模板已停用，请刷新后重试。":
    "A selected template was disabled. Refresh and try again.",
  "项目已包含所选用途，请重试单张或选择其他用途。":
    "This shot is already in the project. Retry it or choose another.",
  "找不到这个项目中的成片。": "Image not found in this project.",
  "成片或审核决定已更新，请刷新并核对最新版本。":
    "The image or decision changed. Refresh and check the latest version.",
  "请先完成该成片的终审。": "Finish the final review first.",
  "当前成片不能执行这项重试，请刷新查看状态。":
    "This image can’t be retried yet. Refresh to check its status.",
  "只有待补拍项目可以替换原图。":
    "Only replace the original when a new photo is requested.",
  "处理已中断，可重新提交这一步。":
    "Processing stopped. Submit this step again.",
  "处理已中断，可重试这张图片。": "Processing stopped. Retry this image.",
};

const operations: Record<string, string> = {
  审核: "Photo review",
  修复: "Retouching",
  生成商品图: "Image generation",
  成片审核: "Image review",
  成片终审: "Final review",
};

export function localizeMessage(message: string, locale: Locale): string {
  if (locale !== "en") return message;
  if (Object.hasOwn(messages, message)) return messages[message];
  for (const [prefix, operation] of Object.entries(operations)) {
    if (!message.startsWith(prefix)) continue;
    switch (message.slice(prefix.length)) {
      case "服务尚未配置，请联系工作室管理员检查模型凭据。":
        return `${operation} isn’t configured. Ask your administrator to check the model credentials.`;
      case "超时，请重试。":
        return `${operation} timed out. Try again.`;
      case "服务暂不可用，请检查模型权限。":
        return `${operation} is unavailable. Check your model access.`;
      case "服务暂时繁忙，请稍后重试。":
        return `${operation} is busy. Try again later.`;
      case "暂时未完成，请重试。":
        return `${operation} didn’t finish. Please try again.`;
    }
  }
  return message;
}
