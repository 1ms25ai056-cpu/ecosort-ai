# EcoSort AI
Requirements: JDK 17+, Maven 3.9+ (or open the folder in IntelliJ / Eclipse / VS Code as a Maven project).

Run:  `mvn spring-boot:run`   then open http://localhost:8080

Edit data: `src/main/resources/data.sql` (guides and centres). Restart to reload.
MySQL: swap the H2 dependency in pom.xml and uncomment the MySQL lines in application.properties.
