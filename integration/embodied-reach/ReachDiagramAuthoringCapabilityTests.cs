using Xunit;

using Hermit.EmbodiedReach;

namespace Hermit.EmbodiedReach.Tests;

public sealed class ReachDiagramAuthoringCapabilityTests
{
    [Fact]
    public void Render_usesVisualizeStaticSvgBackendAndPreservesPoseIdentities()
    {
        var artifact = new ReachDiagramAuthoringCapability().Render(CreateEvidence());

        Assert.Contains("<svg", artifact.Svg, StringComparison.Ordinal);
        Assert.Contains("<polygon", artifact.Svg, StringComparison.Ordinal);
        Assert.Contains("data-entity-id=\"101\"", artifact.Svg, StringComparison.Ordinal);
        Assert.Contains("data-entity-id=\"202\"", artifact.Svg, StringComparison.Ordinal);
        Assert.Contains("data-entity-id=\"303\"", artifact.Svg, StringComparison.Ordinal);
        Assert.Contains("data-entity-id=\"1\"", artifact.Svg, StringComparison.Ordinal);
        Assert.Contains("data-representation=\"near\"", artifact.Svg, StringComparison.Ordinal);
        Assert.Equal(ReachDiagramAuthoringCapability.BackendName, artifact.Backend);
        Assert.Equal("CPU/static SVG", artifact.Execution);
        Assert.False(artifact.GpuExecution);
        Assert.False(artifact.WasPresented);
        Assert.True(artifact.DrawCommandCount > 0);
        Assert.True(artifact.CompletedAtUtc >= artifact.StartedAtUtc);
    }

    [Fact]
    public void Render_isDeterministicForTheSameMeasuredStep()
    {
        var capability = new ReachDiagramAuthoringCapability();
        var evidence = CreateEvidence();

        var first = capability.Render(evidence);
        var second = capability.Render(evidence);

        Assert.Equal(first.Svg, second.Svg);
    }

    [Fact]
    public void Render_rejectsNonFiniteMeasuredState()
    {
        var evidence = CreateEvidence() with { AchievedEndEffectorX = float.NaN };

        Assert.Throws<ArgumentOutOfRangeException>(() =>
            new ReachDiagramAuthoringCapability().Render(evidence));
    }

    private static ReachStepEvidence CreateEvidence() => new(
        AdapterSchemaVersion: 1,
        ModelVersion: "planar-reach-proposal-v1",
        ObservationContractVersion: 1,
        ScenarioId: "hermit-reach-fixture",
        EpisodeId: "browser-reach",
        Seed: 42,
        InputStepIndex: 0,
        TargetShoulderAngleRadians: 0.8,
        TargetElbowAngleRadians: -0.4,
        ShoulderErrorRadians: 0.8,
        ElbowErrorRadians: -0.4,
        RawShoulderCorrectionRadians: 0.4,
        RawElbowCorrectionRadians: -0.2,
        BoundedShoulderCorrectionRadians: 0.12,
        BoundedElbowCorrectionRadians: -0.12,
        MaximumCorrectionRadiansPerStep: 0.12,
        RequestedShoulderTargetRadians: 0.12f,
        RequestedElbowTargetRadians: -0.12f,
        GesturesAcceptedShoulderTargetRadians: 0.05f,
        GesturesAcceptedElbowTargetRadians: -0.05f,
        AchievedShoulderAngleRadians: 0.05f,
        AchievedElbowAngleRadians: -0.05f,
        AchievedEndEffectorX: 1.99f,
        AchievedEndEffectorY: 0.05f,
        OutputStepIndex: 1,
        DeltaTimeSeconds: 0.1f,
        TraceCaptured: true,
        TraceTruncated: false,
        TraceRecords:
        [
            new NeuralTraceEvidence("joint-errors", "values", [0.8, -0.4]),
            new NeuralTraceEvidence("joint-proposals", "pre-activation", [0.4, -0.2])
        ],
        ValidationElapsedTicks: 100,
        InferenceElapsedTicks: 200,
        CommandMappingElapsedTicks: 50,
        GesturesAdvanceElapsedTicks: 75,
        OccurredAtUtc: DateTimeOffset.Parse("2026-12-09T07:20:00Z"));
}
