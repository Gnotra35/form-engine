package storage

import (
	"context"
	"fmt"
	"log"
	"net/url"
	"os"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
	"strings"
	"time"
)

var MinioClient *minio.Client
var PublicMinioClient *minio.Client

func InitMinio() {
	endpoint := os.Getenv("MINIO_ENDPOINT")
	accessKeyID := os.Getenv("MINIO_ACCESS_KEY")
	secretAccessKey := os.Getenv("MINIO_SECRET_KEY")
	useSSL := false // Set to true if using HTTPS

	var err error
	MinioClient, err = minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKeyID, secretAccessKey, ""),
		Secure: useSSL,
	})
	if err != nil {
		log.Fatalln("Error initializing MinIO client:", err)
	}

	// Initialize Public MinIO client for presigning
	publicEndpointFull := os.Getenv("MINIO_PUBLIC_URL")
	if publicEndpointFull == "" {
		log.Println("[WARN] MINIO_PUBLIC_URL not set. Public URLs might be incorrect.")
		return
	}

	u, err := url.Parse(publicEndpointFull)
	if err == nil {
		PublicMinioClient, err = minio.New(u.Host, &minio.Options{
			Creds:  credentials.NewStaticV4(accessKeyID, secretAccessKey, ""),
			Secure: u.Scheme == "https",
		})
		if err != nil {
			log.Printf("Error initializing Public MinIO client: %v\n", err)
		} else {
			log.Printf("Public MinIO client initialized for host: %s\n", u.Host)
		}
	}

	log.Printf("Successfully connected to MinIO at %s", endpoint)

	// Create buckets if they don't exist
	publicBuckets := []string{
		os.Getenv("MINIO_BUCKET_PRODUCTS"),
	}
	privateBuckets := []string{
		os.Getenv("MINIO_BUCKET_FORMS"),
		os.Getenv("MINIO_BUCKET_EXCHANGE"),
	}

	for _, bucketName := range publicBuckets {
		if bucketName == "" {
			continue
		}
		createBucketAndSetPolicy(bucketName, true)
	}

	for _, bucketName := range privateBuckets {
		if bucketName == "" {
			continue
		}
		createBucketAndSetPolicy(bucketName, false)
	}
}

func createBucketAndSetPolicy(bucketName string, isPublic bool) {
	err := MinioClient.MakeBucket(context.Background(), bucketName, minio.MakeBucketOptions{})
	if err != nil {
		exists, errBucketExists := MinioClient.BucketExists(context.Background(), bucketName)
		if errBucketExists == nil && exists {
			log.Printf("Bucket %s already exists\n", bucketName)
		} else {
			log.Printf("Error creating bucket %s: %v\n", bucketName, err)
			return
		}
	} else {
		log.Printf("Successfully created bucket %s\n", bucketName)
	}

	if isPublic {
		policy := fmt.Sprintf(`{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"AWS":["*"]},"Action":["s3:GetBucketLocation","s3:ListBucket"],"Resource":["arn:aws:s3:::%s"]},{"Effect":"Allow","Principal":{"AWS":["*"]},"Action":["s3:GetObject"],"Resource":["arn:aws:s3:::%s/*"]}]}`, bucketName, bucketName)
		err = MinioClient.SetBucketPolicy(context.Background(), bucketName, policy)
		if err != nil {
			log.Printf("Error setting policy for bucket %s: %v\n", bucketName, err)
		}
	}
}

// GetPresignedURL generates a temporary public URL for a private object
func GetPresignedURL(bucketName, objectName string) (string, error) {
	if PublicMinioClient == nil {
		return "", fmt.Errorf("public minio client not initialized")
	}

	// If it's already a URL or base64, return as is
	if strings.HasPrefix(objectName, "http://") || strings.HasPrefix(objectName, "https://") || strings.HasPrefix(objectName, "data:") {
		return objectName, nil
	}

	reqParams := make(url.Values)
	// Inline viewing for browser preview
	reqParams.Set("response-content-disposition", "inline")

	presignedURL, err := PublicMinioClient.PresignedGetObject(context.Background(), bucketName, objectName, time.Hour*24, reqParams)
	if err != nil {
		return "", err
	}

	return presignedURL.String(), nil
}
