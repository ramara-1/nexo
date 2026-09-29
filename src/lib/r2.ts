import { S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { PutObjectCommand } from "@aws-sdk/client-s3";

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} não está configurada.`);
  return value;
}

export function r2Configuration() {
  const accountId = required("R2_ACCOUNT_ID");
  const bucket = required("R2_BUCKET");
  const publicUrl = required("R2_PUBLIC_URL").replace(/\/$/, "");
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: required("R2_ACCESS_KEY_ID"),
      secretAccessKey: required("R2_SECRET_ACCESS_KEY"),
    },
  });
  return { client, bucket, publicUrl };
}

export async function createR2UploadUrl(input: {
  key: string;
  contentType: string;
}) {
  const { client, bucket, publicUrl } = r2Configuration();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: input.key,
    ContentType: input.contentType,
  });
  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 5 * 60 });
  return { uploadUrl, url: `${publicUrl}/${input.key}` };
}

export async function uploadedR2Object(input: { key: string }) {
  const { HeadObjectCommand } = await import("@aws-sdk/client-s3");
  const { client, bucket } = r2Configuration();
  return client.send(new HeadObjectCommand({ Bucket: bucket, Key: input.key }));
}