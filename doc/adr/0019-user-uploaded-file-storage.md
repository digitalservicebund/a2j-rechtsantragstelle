# 19. User-uploaded File Storage

## Status

- 2025-01-20: Drafted
- 2025-01-21: Merged
- 2025-01-22: Edited (Renumbered from `0015`)
- 2025-01-27: Edited (Added TTL, clarified retrieval)
- 2025-04-04: Edited (Added chronological status)
- 2025-04-08: Edited (Added Bucket Flooding section)
- 2025-05-06: Edited (Edited & renamed `Bucket Flooding` to `Bucket Security`)
- 2026-12-18: Edited (Redis replaced by Valkey, see ADR 0035)

## Context

When users fill out an Antrag, oftentimes they will need to upload additional documents as a part of their application. We currently do not have a file upload and storage architecture in place, and need to decide how we'd like to implement one. A few considerations:

- We need to also be able to store metadata about the file, like which session it came from, the size of the file, etc.
- Files, like user data, must also be deleted after 24 hours, when the cookie gets invalidated.

## Proposal

We store the actual file in bucket storage, and the accompanying metadata along with the user's session data in Valkey. The flow might look something like this:

1. User clicks upload button. API request to bucket storage is made with the file and session ID/some hash of the current session to link the two together.
   1. Upon failure, display error to user
   2. Upon success, store returned entity ID along with file metadata in an array, something like `filesUploaded`, alongside Antrag data in Valkey.
2. On the Preview Page, files are retrieved via their entity IDs from bucket storage, merged into the PDF and displayed to the user for verification.
3. If a user deletes a file, make an API delete request, and upon success, erase the matching entry in the Valkey/user data

## File Expiration problem

We need a way to expire the user-uploaded files at the same time that their session cookie gets invalidated, i.e. 24 hours after upload. For this, we have several options. For now:

- Set bucket object expiration to 24hrs. This means that user data will theoretically outlive user-uploaded files, as user data expiry is refreshed upon every access. See consequences section for an example.

To think about later:

- [Valkey Pub/Sub client listening to EXPIRY events](https://redis.io/docs/latest/develop/use/keyspace-notifications/#timing-of-expired-events); upon EXPIRY, delete any associated files in bucket storage
  - Could live in the app as a singleton service that listens to Valkey expiration events

## Bucket security / Known issues

### Leaking of file existence

Accessing an existing file lead to different error (`InvalidArgument`) than accessing a non-existing path (`Access Denied`). This leaks information about file existence, ie a side channel attack. No easy solution via configuration was found. We have decided to accept this risk, as filenames are randomized, not attributable and only valid for 24 hours.

### Bucket size and alerts

The only way to restrict a buckets size is via the OTC API. There is also no way to set up alerts. We accept this risk for now.

## Alternatives considered

We considered simply storing the file in Valkey, but ultimately decided against it because:

- Cache hits/page loads with blob data would be really slow
- Valkey memory is limited as-is, and we'd probably have to find a way to compress or snapshot our data to avoid this
- Migrating from Valkey -> a relational database (like when we start handling user accounts) is painful, but migrating from bucket storage is not

## Consequences

- We'll need a new, separate bucket for user-uploaded files
- User files will expire after 24 hours, regardless of their last access time
  - for example: User uploads Beleg but doesn't fully complete Antrag. Data and files are both saved for 24 hours. User returns to the Antrag, 12 hours later. Data expiration resets to 24 hours, but file(s) still expire(s) in 12 hours.
  - It is then possible for a user to return to the Antrag >24 hours after initially starting, to find their files deleted, in which case they will have to re-upload them.

## Next Actions

Build minimal proof-of-concept, including an "ugly" upload button and all infrastructure, available behind a feature flag on Staging.
