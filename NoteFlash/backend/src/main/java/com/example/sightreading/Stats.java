package com.example.sightreading;

public final class Stats {
    private Stats() {}

    public record Summary(int attempts, int correct, double accuracy, int sessions) {}

    public record NoteStat(String note, int attempts, int correct, double accuracy, Integer avgMs) {}

    public record Confusion(String target, String pressed, int count) {}

    public record Daily(String day, int attempts, int correct, double accuracy, Integer avgMs) {}
}
