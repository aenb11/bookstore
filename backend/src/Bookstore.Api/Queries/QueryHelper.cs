namespace Bookstore.Api.Queries;

public static class QueryHelper
{
    public static string? ToLikePattern(this string? input)
    {
        var trimmed = input?.Trim();
        if (string.IsNullOrWhiteSpace(trimmed))
            return null;

        var escaped = trimmed.Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_");

        return $"%{escaped}%";
    }
}
