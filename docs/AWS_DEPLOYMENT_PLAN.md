# AWS deployment plan

The application is finished and runs anywhere Docker runs. Everything below is the
**cloud engineering project**: building the AWS platform around it, step by step,
first in the console and then in Terraform.

Nothing in this document has been deployed yet.

## Target architecture

```mermaid
flowchart LR
    user([Users]) -->|HTTPS| alb[Application Load Balancer<br/>ACM certificate]
    alb --> ecs[ECS Fargate service<br/>eldov-bidos container]
    ecs -->|private subnet| rds[(RDS PostgreSQL)]
    ecs -->|IAM role| s3[(Private S3 bucket<br/>documents)]
    ecs -->|IAM role| ses[Amazon SES<br/>alert emails]
    ecs -->|secrets at start| sm[Secrets Manager]
    sched[EventBridge Scheduler<br/>daily 07:00 WAT] -->|POST /api/jobs/alerts| alb
    ecs --> cw[CloudWatch logs, metrics, alarms]
    gh[GitHub Actions<br/>OIDC] -->|push image| ecr[ECR]
    ecr --> ecs
```

## How the app maps to AWS

| App setting | AWS service |
|---|---|
| `DATABASE_URL`, `DATABASE_SSL=require` | Amazon RDS for PostgreSQL 16, private subnets, no public access |
| `STORAGE_DRIVER=s3`, `S3_BUCKET` | Private S3 bucket: Block Public Access on, SSE encryption, versioning |
| `EMAIL_DRIVER=ses`, `EMAIL_FROM` | Amazon SES with a verified domain or sender (leave the sandbox for real use) |
| `AUTH_SECRET`, `CRON_SECRET`, DB password | AWS Secrets Manager, injected into the ECS task |
| `/api/health` | ALB target group health check |
| `POST /api/jobs/alerts` with `Authorization: Bearer $CRON_SECRET` | EventBridge Scheduler, daily, through an API destination |
| Container logs (stdout) | CloudWatch Logs |
| AWS credentials | **None in the app.** The ECS task role grants S3 and SES access |

## Phases

1. **Network**: VPC with public subnets (ALB), private subnets (ECS, RDS), security groups (ALB → app on 3000, app → RDS on 5432 only).
2. **Database**: RDS PostgreSQL, automated backups, test a point-in-time restore.
3. **Storage**: private S3 bucket and an IAM policy limited to that bucket.
4. **Secrets**: Secrets Manager for `AUTH_SECRET`, `CRON_SECRET`, `DATABASE_URL`.
5. **Container**: ECR repository, push the image, ECS Fargate service behind an ALB with HTTPS (ACM).
6. **Email**: SES identity, move out of the sandbox, set `EMAIL_DRIVER=ses`.
7. **Scheduler**: EventBridge Scheduler calls the alert job every morning.
8. **Monitoring**: CloudWatch alarms (5xx, unhealthy targets, RDS CPU and storage, job failures), budget alert.
9. **CI/CD**: GitHub Actions with OIDC to build, push to ECR and deploy to ECS. No stored AWS keys.
10. **Terraform**: everything above as code, with dev and prod environments.

## Cost guardrails

The AWS credit is limited. Use the smallest sizes (Fargate 0.25 vCPU / 0.5 GB,
`db.t4g.micro`), one NAT gateway or VPC endpoints instead, and destroy dev when you're not using it.
Set an AWS Budget alert before creating anything.
