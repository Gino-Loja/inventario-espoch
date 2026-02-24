import {
  S3Client,
  CreateBucketCommand,
  HeadBucketCommand,
  BucketAlreadyExists,
  BucketAlreadyOwnedByYou,
} from "@aws-sdk/client-s3";
import "dotenv/config";

const BUCKETS = ["items", "documents", "assets"];

function getStorageConfig() {
  const endpoint = process.env.S3_ENDPOINT;
  const accessKey = process.env.S3_ACCESS_KEY;
  const secretKey = process.env.S3_SECRET_KEY;
  const region = process.env.S3_REGION ?? "us-east-1";
  const useSSL = process.env.S3_USE_SSL === "true";

  if (!endpoint || !accessKey || !secretKey) {
    throw new Error(
      "Storage config missing. Required: S3_ENDPOINT, S3_ACCESS_KEY, S3_SECRET_KEY"
    );
  }

  return { endpoint, accessKey, secretKey, region, useSSL };
}

async function main() {
  const config = getStorageConfig();

  const endpoint = config.endpoint.startsWith("http")
    ? config.endpoint
    : `http${config.useSSL ? "s" : ""}://${config.endpoint}`;

  const client = new S3Client({
    region: config.region,
    endpoint,
    credentials: {
      accessKeyId: config.accessKey,
      secretAccessKey: config.secretKey,
    },
    forcePathStyle: true,
  });

  console.log(`Connecting to S3 at ${endpoint}`);
  console.log(`Region: ${config.region}`);
  console.log("");

  for (const bucket of BUCKETS) {
    try {
      const headCommand = new HeadBucketCommand({ Bucket: bucket });
      await client.send(headCommand);
      console.log(`✓ Bucket "${bucket}" already exists`);
    } catch (error) {
      if ((error as { name?: string })?.name === "NotFound" || (error as { Code?: string })?.Code === "NoSuchBucket") {
        try {
          const createCommand = new CreateBucketCommand({
            Bucket: bucket,
            CreateBucketConfiguration:
              config.region !== "us-east-1"
                ? { LocationConstraint: config.region as never }
                : undefined,
          });
          await client.send(createCommand);
          console.log(`✓ Bucket "${bucket}" created successfully`);
        } catch (createError) {
          if (
            createError instanceof BucketAlreadyExists ||
            createError instanceof BucketAlreadyOwnedByYou
          ) {
            console.log(`✓ Bucket "${bucket}" already exists (owned by you)`);
          } else {
            console.error(`✗ Failed to create bucket "${bucket}":`, createError);
          }
        }
      } else if (
        error instanceof BucketAlreadyExists ||
        error instanceof BucketAlreadyOwnedByYou
      ) {
        console.log(`✓ Bucket "${bucket}" already exists`);
      } else {
        console.error(`✗ Error checking bucket "${bucket}":`, error);
      }
    }
  }

  console.log("\nDone!");
}

main().catch(console.error);
