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

variable "database_password" {
  type        = string
  description = "Database password supplied through TF_VAR_database_password or a secret manager."
  sensitive   = true
}

resource "aws_ecr_repository" "api_repo" {
  name = "${var.project_name}-api"
}

resource "aws_ecs_cluster" "cluster" {
  name = "${var.project_name}-cluster"
}

resource "aws_db_instance" "postgres" {
  identifier = "${var.project_name}-db"
  engine = "postgres"
  allocated_storage = 20
  instance_class = "db.t3.micro"
  name = "securitykpidb"
  username = "dbadmin"
  password = var.database_password
  storage_encrypted = true
  skip_final_snapshot = false
  final_snapshot_identifier = "${var.project_name}-final-snapshot"
  publicly_accessible = false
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
