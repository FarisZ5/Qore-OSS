# Qore analytics event reference

The app dispatches privacy-filtered `qore:analytics` browser events and mirrors them to `window.dataLayer` only when a provider has created that array. No analytics vendor is installed.

Allowed properties are non-sensitive values such as `plan`, `tier`, `source`, and `is_first`. Keys referring to names, emails, clients, health, injuries, workout content, exercises, phone numbers, or messages are dropped. UTM parameters are stored for the browser session.

Core funnel names: `homepage_viewed`, `primary_cta_clicked`, `signup_started`, `signup_completed`, `first_client_created`, `first_program_created`, `ai_generation_started`, `ai_generation_succeeded`, `ai_generation_failed`, `program_edited`, `pdf_export_started`, `pdf_export_completed`, `pricing_viewed`, `checkout_started`, `subscription_completed`, `trial_started`, `trial_converted`, `cancellation_requested`, and `subscription_cancelled`.

Before production analytics is enabled, the owner must choose a provider, document consent requirements, validate event delivery, and confirm that no sensitive client or account content enters the payload.
