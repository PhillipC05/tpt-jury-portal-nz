# Security Policy

## Supported Versions

This project is pre-1.0. Security fixes are applied to the `main` branch only.

| Version | Supported |
|---------|-----------|
| main    | Yes       |

## Reporting a Vulnerability

This system handles sensitive personal data and integrates with government identity infrastructure (RealMe / Department of Internal Affairs). Please treat security issues with appropriate care.

**Do not open a public GitHub issue for security vulnerabilities.**

Instead, report via GitHub's private [Security Advisories](https://github.com/tpt-nz/tpt-jury-portal-nz/security/advisories/new) feature. Include:

- A description of the vulnerability and its potential impact
- Steps to reproduce or a proof-of-concept (if safe to share)
- Any suggested mitigations

You can expect an acknowledgement within 48 hours and a status update within 7 days.

## Scope

Issues of particular concern for this project:

- Authentication or session bypass (RealMe SAML integration)
- Unauthorised access to juror personal information
- Token forgery or prediction (summons claim tokens)
- SQL injection or data exfiltration
- Privilege escalation between juror and court-staff roles
- Information disclosure in error responses

## Out of Scope

- Vulnerabilities in the RealMe/DIA identity platform itself (report those to DIA)
- Issues only reproducible against a misconfigured deployment
- Denial-of-service attacks against local development setups
