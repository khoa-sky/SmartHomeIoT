using Xunit;

// The PostgreSQL test database is shared by repository and migration tests.
// Disable collection parallelism so one class cannot truncate tables under another.
[assembly: CollectionBehavior(DisableTestParallelization = true)]
