import { Client } from "minio";

type MinioConfig = {
  endPoint: string;
  region: string;
  useSSL: boolean;
  accessKey: string;
  secretKey: string;
};

export const getMinioConfig = (): MinioConfig => {
  const endPoint = process.env.S3_ENDPOINT;
  const accessKey = process.env.S3_ACCESS_KEY;
  const secretKey = process.env.S3_SECRET_KEY;
  const region = process.env.S3_REGION ?? "us-east-1";

  if (!endPoint || !accessKey || !secretKey) {
    throw new Error("MINIO_CONFIG_MISSING");
  }

  return {
    endPoint,
    useSSL: process.env.MINIO_USE_SSL === "true",
    accessKey,
    secretKey,
    region,
    // bucket: process.env.MINIO_ITEMS_BUCKET ?? ITEMS_BUCKET,
  };
};

export const createMinioClient = () => {
  const config = getMinioConfig();

  return {
    client: new Client({
      endPoint: config.endPoint,
      region: config.region,
      // port: config.port,
      useSSL: config.useSSL,
      accessKey: config.accessKey,
      secretKey: config.secretKey,
    }),
    // bucket: config.bucket,
    config,
  };
};

export const ensureBucket = async (client: Client, bucket: string) => {
  const exists = await client.bucketExists(bucket);

  if (!exists) {
    await client.makeBucket(bucket);
  }
};

// export const buildObjectUrl = (input: { bucket: string; key: string }) => {
//   const config = getMinioConfig();
//   const protocol = config.useSSL ? "https" : "http";
//   const host = `${config.endPoint}:${config.port}`;

//   return `${protocol}://${host}/${input.bucket}/${input.key}`;
// };
