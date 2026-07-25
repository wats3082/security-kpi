provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "project_name" {
  type    = string
  default = "security-kpi"
}

# Basic placeholders for common infra components. Fill with real values and
# secure secrets in a separate vars file or via your CI pipeline.

resource "aws_ecr_repository" "api_repo" {
  name = "${var.project_name}-api"
}

resource "aws_ecs_cluster" "cluster" {
  name = "${var.project_name}-cluster"
}

# Example RDS Postgres instance (small, for dev). Replace instance_class
# and remove publicly_accessible in production.
resource "aws_db_instance" "postgres" {
  identifier = "${var.project_name}-db"
  engine = "postgres"
  allocated_storage = 20
  instance_class = "db.t3.micro"
  name = "securitykpidb"
  username = "dbadmin"
  password = "changeme"
  skip_final_snapshot = true
  publicly_accessible = true
}

# Placeholder Cognito user pool for auth; tighten settings for production.
resource "aws_cognito_user_pool" "users" {
  name = "${var.project_name}-users"
}

output "ecr_repo_url" {
  value = aws_ecr_repository.api_repo.repository_url
}

output "ecs_cluster_name" {
  value = aws_ecs_cluster.cluster.name
}

output "rds_endpoint" {
  value = aws_db_instance.postgres.address
}

output "cognito_user_pool_id" {
  value = aws_cognito_user_pool.users.id
}
