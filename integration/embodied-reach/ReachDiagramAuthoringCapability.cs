using System.Numerics;
using TheSingularityWorkshop.Visualize;

namespace Hermit.EmbodiedReach;

/// <summary>Describes the actual static SVG artifact produced for one measured reach step.</summary>
public sealed record ReachDiagramArtifact(
    string Svg,
    string Backend,
    string Execution,
    bool GpuExecution,
    bool WasPresented,
    int DrawCommandCount,
    DateTimeOffset StartedAtUtc,
    DateTimeOffset CompletedAtUtc);

/// <summary>
/// Host-owned authoring capability that turns a measured reach result into a Visualize SVG artifact.
/// This is CPU-side static authoring, not a GPU presentation backend.
/// </summary>
public sealed class ReachDiagramAuthoringCapability
{
    public const string CapabilityId = "visualize.svg.render";
    public const string BackendName = "Visualize.SvgVisualizerBackend";

    private const int Width = 800;
    private const int Height = 600;
    private const float MinX = -2.4f;
    private const float MaxX = 2.4f;
    private const float MinY = -2.2f;
    private const float MaxY = 2.2f;

    private static readonly Vector4 DesiredColor = new(0.95f, 0.62f, 0.16f, 0.48f);
    private static readonly Vector4 AcceptedColor = new(0.22f, 0.48f, 0.96f, 0.68f);
    private static readonly Vector4 AchievedColor = new(0.12f, 0.88f, 0.66f, 1f);
    private static readonly Vector4 RootColor = new(0.88f, 0.94f, 1f, 1f);

    /// <summary>Renders desired, Gestures-accepted, and achieved poses into a deterministic SVG artifact.</summary>
    public ReachDiagramArtifact Render(ReachStepEvidence evidence)
    {
        ArgumentNullException.ThrowIfNull(evidence);
        ValidateEvidence(evidence);

        var startedAt = DateTimeOffset.UtcNow;
        var vertices = new List<VisualizerVertex>();
        var indices = new List<uint>();
        var commands = new List<VisualizerDrawCommand>();
        var materialIds = new Dictionary<Vector4, VisualizerResourceId>();
        var materials = new List<(VisualizerResourceId Id, Vector4 Color)>();
        var geometryId = new VisualizerResourceId(1);

        VisualizerResourceId MaterialFor(Vector4 color)
        {
            if (materialIds.TryGetValue(color, out var existing))
                return existing;
            var id = new VisualizerResourceId((ulong)materials.Count + 1);
            materialIds.Add(color, id);
            materials.Add((id, color));
            return id;
        }

        void AddPolygon(IReadOnlyList<Vector2> points, Vector4 color, ulong entityId)
        {
            if (points.Count < 3)
                throw new ArgumentException("A Visualize polygon requires at least three points.", nameof(points));

            var firstIndex = indices.Count;
            var firstVertex = vertices.Count;
            foreach (var point in points)
            {
                var x = 2f * ((point.X - MinX) / (MaxX - MinX)) - 1f;
                var y = 1f - 2f * ((point.Y - MinY) / (MaxY - MinY));
                vertices.Add(new VisualizerVertex(
                    new Vector3(x, y, 0f),
                    Vector3.UnitZ,
                    Vector2.Zero,
                    Vector4.One));
            }

            for (var corner = 1; corner < points.Count - 1; corner++)
            {
                indices.Add((uint)firstVertex);
                indices.Add((uint)(firstVertex + corner));
                indices.Add((uint)(firstVertex + corner + 1));
            }

            var indexCount = indices.Count - firstIndex;
            commands.Add(new VisualizerDrawCommand(
                geometryId,
                MaterialFor(color),
                Matrix4x4.Identity,
                indexCount,
                firstIndex,
                baseVertex: 0,
                representation: VisualizerRepresentation.Near,
                entity: new VisualizerEntityId(entityId)));
        }

        void AddSegment(Vector2 start, Vector2 end, float thickness, Vector4 color, ulong entityId)
        {
            var delta = end - start;
            var length = delta.Length();
            if (!float.IsFinite(length) || length < 0.00001f)
                return;
            var perpendicular = new Vector2(-delta.Y / length, delta.X / length) * (thickness * 0.5f);
            AddPolygon(
                [start + perpendicular, end + perpendicular, end - perpendicular, start - perpendicular],
                color,
                entityId);
        }

        void AddCircle(Vector2 center, float radius, Vector4 color, ulong entityId)
        {
            const int sides = 16;
            var points = new Vector2[sides];
            for (var index = 0; index < sides; index++)
            {
                var angle = (MathF.PI * 2f * index) / sides;
                points[index] = center + new Vector2(MathF.Cos(angle), MathF.Sin(angle)) * radius;
            }
            AddPolygon(points, color, entityId);
        }

        static Vector2 EndEffector(double shoulder, double elbow)
        {
            var combined = shoulder + elbow;
            return new Vector2(
                (float)(Math.Cos(shoulder) + Math.Cos(combined)),
                (float)(Math.Sin(shoulder) + Math.Sin(combined)));
        }

        static Vector2 Elbow(double shoulder) =>
            new((float)Math.Cos(shoulder), (float)Math.Sin(shoulder));

        void AddPose(double shoulder, double elbow, Vector2 endEffector, float thickness, float markerRadius, Vector4 color, ulong entityId)
        {
            var root = Vector2.Zero;
            var elbowPoint = Elbow(shoulder);
            AddSegment(root, elbowPoint, thickness, color, entityId);
            AddSegment(elbowPoint, endEffector, thickness, color, entityId);
            AddCircle(elbowPoint, markerRadius * 0.72f, color, entityId);
            AddCircle(endEffector, markerRadius, color, entityId);
        }

        var desiredEnd = EndEffector(evidence.TargetShoulderAngleRadians, evidence.TargetElbowAngleRadians);
        var acceptedEnd = EndEffector(
            evidence.GesturesAcceptedShoulderTargetRadians,
            evidence.GesturesAcceptedElbowTargetRadians);
        var achievedEnd = new Vector2(evidence.AchievedEndEffectorX, evidence.AchievedEndEffectorY);

        AddPose(evidence.TargetShoulderAngleRadians, evidence.TargetElbowAngleRadians,
            desiredEnd, 0.026f, 0.075f, DesiredColor, 101);
        AddPose(evidence.GesturesAcceptedShoulderTargetRadians, evidence.GesturesAcceptedElbowTargetRadians,
            acceptedEnd, 0.040f, 0.085f, AcceptedColor, 202);
        AddPose(evidence.AchievedShoulderAngleRadians, evidence.AchievedElbowAngleRadians,
            achievedEnd, 0.060f, 0.095f, AchievedColor, 303);
        AddCircle(Vector2.Zero, 0.11f, RootColor, 1);

        var resources = new VisualizerResourceCatalog();
        resources.SetGeometry(geometryId, new VisualizerGeometry(1, vertices, indices));
        foreach (var (id, color) in materials)
            resources.SetMaterial(id, new VisualizerMaterial(1, color));

        var frame = new VisualizerFrame(
            new VisualizerView(Vector3.Zero, Matrix4x4.Identity, Matrix4x4.Identity),
            commands);
        var backend = new SvgVisualizerBackend(_ => { }, Width, Height, "#0b1020");
        string svg;
        try
        {
            svg = backend.BuildSvg(frame, resources);
        }
        finally
        {
            backend.DisposeAsync().GetAwaiter().GetResult();
        }

        return new ReachDiagramArtifact(
            svg,
            BackendName,
            "CPU/static SVG",
            GpuExecution: false,
            WasPresented: false,
            DrawCommandCount: commands.Count,
            StartedAtUtc: startedAt,
            CompletedAtUtc: DateTimeOffset.UtcNow);
    }

    private static void ValidateEvidence(ReachStepEvidence evidence)
    {
        var values = new[]
        {
            evidence.TargetShoulderAngleRadians,
            evidence.TargetElbowAngleRadians,
            evidence.GesturesAcceptedShoulderTargetRadians,
            evidence.GesturesAcceptedElbowTargetRadians,
            evidence.AchievedShoulderAngleRadians,
            evidence.AchievedElbowAngleRadians,
            evidence.AchievedEndEffectorX,
            evidence.AchievedEndEffectorY
        };
        if (values.Any(value => !double.IsFinite(value)))
            throw new ArgumentOutOfRangeException(nameof(evidence), "Reach diagram inputs must be finite.");
    }
}
