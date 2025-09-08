S1M CI/CD Flow Overview

1\. Developer Commit → Jenkins Trigger

* When a developer pushes code to the repository, Jenkins automatically starts the pipeline using a webhook.

2\. Build and Compile

* Jenkins compiles the source code, resolves dependencies, and packages the application (e.g. .war file for JBoss).

3\. Bake JBoss

* The compiled application is baked into a deployable image (e.g. Docker image or AWS AMI) with JBoss pre-installed.

4\. Predeploy

* Pre-deployment tasks are executed:
* Configuration validation
* Environment setup
* DB2 Integration: Database migration scripts are run, and build metadata (e.g. build number, timestamp) is inserted into a DB2 audit table.

5\. RAT Test

* Regression, Acceptance, and Testing phase:
* Automated tests are run to verify application functionality and database integrity.
* Ensures the system is stable before deployment.
* Deploy to AWS via Spinnaker
