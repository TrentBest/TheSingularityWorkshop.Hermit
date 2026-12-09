using Hermit.EmbodiedReach;
using Hermit.EmbodiedReach.Browser;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.AspNetCore.Components.WebAssembly.Hosting;

var builder = WebAssemblyHostBuilder.CreateDefault(args);
builder.RootComponents.Add<Root>("#app");
builder.Services.AddSingleton<ReachDiagramAuthoringCapability>();
builder.RootComponents.Add<HeadOutlet>("head::after");
await builder.Build().RunAsync();
