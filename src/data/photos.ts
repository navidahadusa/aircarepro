/**
 * Real job photos from the owner's live site (aircareprohvac.com). Selected by
 * Maya Lin + Chloe Vance. Alt text describes only what is visible: no invented
 * locations, names or claims. Confirmed by the owner (2026-11-19) as the company's own job photos.
 */
import type { ImageMetadata } from 'astro';
import rooftopMiniSplit from '../assets/photos/technician-rooftop-mini-split.webp';
import gangwayCondenser from '../assets/photos/technician-condenser-chicago-gangway.webp';
import gasPressureTest from '../assets/photos/furnace-gas-pressure-test.jpg';
import furnaceDiagnostics from '../assets/photos/furnace-repair-diagnostics.jpg';
import rooftopSkyline from '../assets/photos/rooftop-ac-chicago-skyline.jpg';
import boilerCirculator from '../assets/photos/boiler-circulator-pump.jpg';
// Owner's job photos sent 2026-11-19 (resized, location metadata stripped)
import newBoiler from '../assets/photos/jobs/new-boiler-installation.jpg';
import boilerControl from '../assets/photos/jobs/boiler-control-circulator-pump.jpg';
import airVentNew from '../assets/photos/jobs/boiler-air-vent-new.jpg';
import airVentCorroded from '../assets/photos/jobs/boiler-air-vent-corroded.jpg';
import heatExchanger from '../assets/photos/jobs/furnace-heat-exchanger-removed.jpg';
import corrodedFlue from '../assets/photos/jobs/corroded-flue-vent-pipe.jpg';
import burnersCleaning from '../assets/photos/jobs/boiler-burners-removed-cleaning.jpg';
import blowerWheel from '../assets/photos/jobs/furnace-blower-wheel-cleaned.jpg';
import zoneValves from '../assets/photos/jobs/hydronic-zone-valves.jpg';
import uvSanitizer from '../assets/photos/jobs/uv-air-sanitizer-installed.jpg';
import humidifier from '../assets/photos/jobs/whole-home-humidifier-installed.jpg';
import acGauges from '../assets/photos/jobs/ac-condenser-gauges.jpg';
import boilerBurnerService from '../assets/photos/jobs/boiler-burner-service.jpg';
import steamBoiler from '../assets/photos/jobs/steam-boiler-controls.jpg';
import rooftopCondenserSkyline from '../assets/photos/jobs/rooftop-condenser-chicago-skyline.jpg';
import payneFurnace from '../assets/photos/jobs/payne-furnace-basement.jpg';
import carrierFurnace from '../assets/photos/jobs/carrier-high-efficiency-furnace.jpg';
// Owner job photos sent 2026-11-26 (metadata stripped on import).
import gaugeGlassClogged from '../assets/photos/jobs/steam-boiler-gauge-glass-clogged.jpg';
import gaugeGlassValve from '../assets/photos/jobs/steam-boiler-gauge-glass-valve-sediment.jpg';
import pigtailCleaned from '../assets/photos/jobs/steam-boiler-pigtail-cleaned.jpg';
import blowerWheelWashing from '../assets/photos/jobs/furnace-blower-wheel-washing.jpg';
import inducerInstalled from '../assets/photos/jobs/furnace-inducer-motor-installed.jpg';
import inducerRemoved from '../assets/photos/jobs/furnace-inducer-assembly-removed.jpg';
import thermostatModule from '../assets/photos/jobs/wireless-thermostat-equipment-module-furnace.jpg';
import wirelessThermostat from '../assets/photos/jobs/honeywell-wireless-thermostat-installed.jpg';
import newCondenserRoof from '../assets/photos/jobs/new-ac-condenser-rooftop.jpg';
import dirtyCondenserCoil from '../assets/photos/jobs/condenser-coil-before-cleaning.jpg';
import nitrogenTest from '../assets/photos/jobs/nitrogen-pressure-test.jpg';
import horizontalFurnace from '../assets/photos/jobs/horizontal-furnace-tight-space.jpg';
import coilBrushing from '../assets/photos/jobs/technician-brushing-condenser-coil.jpg';
import fanCoilAssembly from '../assets/photos/jobs/technician-fan-coil-assembly.jpg';
import coilCleanerSpray from '../assets/photos/jobs/technician-coil-cleaner-spray.jpg';
import miniSplitInstall from '../assets/photos/jobs/technicians-mini-split-install.jpg';
import zoneHumidifierWiring from '../assets/photos/jobs/furnace-zone-humidifier-wiring.jpg';
import blowerMotor from '../assets/photos/jobs/ecm-blower-motor-replacement.jpg';
// Owner's job photos sent 2026-12-11 (resized, location metadata stripped)
import boilerFeedValve from '../assets/photos/jobs/boiler-feed-valve-shutoff-valves.jpg';
import rustedVentChimney from '../assets/photos/jobs/rusted-vent-pipe-chimney-connection.jpg';
import crawlSpaceFurnace from '../assets/photos/jobs/crawl-space-horizontal-furnace-service.jpg';
import corrodedBoilerPipe from '../assets/photos/jobs/corroded-boiler-pipe-circulator-flange.jpg';
import leakingFeedValve from '../assets/photos/jobs/leaking-boiler-feed-valve-corrosion.jpg';
// Owner's job photos sent 2026-12-13: full repipe of a hot-water boiler in Lincolnwood (owner 2026-12-14/15)
import scaledFeedValve from '../assets/photos/jobs/scaled-boiler-feed-valve-removed.jpg';
import corrodedZoneFittings from '../assets/photos/jobs/corroded-boiler-zone-fittings.jpg';
import cuttingCirculatorPiping from '../assets/photos/jobs/cutting-out-rusted-boiler-circulator-piping.jpg';
import drainingExpansionTank from '../assets/photos/jobs/draining-hot-water-boiler-expansion-tank.jpg';
import boilerRepipeAssembly from '../assets/photos/jobs/new-copper-boiler-repipe-assembly.jpg';
// Owner's job photos sent 2026-12-15: AC installation in Lincoln Park, Chicago (rooftop condenser)
import oldAcRoofBefore from '../assets/photos/jobs/old-ac-condenser-flat-roof-before.jpg';
import oldAcRemoved from '../assets/photos/jobs/old-ac-condenser-removed-roof.jpg';
import newAcRoof from '../assets/photos/jobs/new-ac-condenser-installed-flat-roof.jpg';
import newAcWiringRain from '../assets/photos/jobs/new-ac-condenser-wiring-rain-umbrella.jpg';
import furnaceR454bSensor from '../assets/photos/jobs/furnace-r454b-coil-leak-sensor.jpg';
import a2lControlBoard from '../assets/photos/jobs/a2l-refrigerant-leak-control-board.jpg';
import zonePanelWired from '../assets/photos/jobs/hz322-zone-panel-wired-before-startup.jpg';
import zonePanelNormal from '../assets/photos/jobs/hz322-zone-panel-normal-mode.jpg';
import ecobeeZoneThermostat from '../assets/photos/jobs/ecobee-zone-thermostat.jpg';
import waterHeaterBefore from '../assets/photos/jobs/water-heater-corroded-connections-before.jpg';
import waterHeaterAfter from '../assets/photos/jobs/water-heater-new-flex-connectors-after.jpg';
import spacepakOnVan from '../assets/photos/jobs/spacepak-fan-coil-unit-on-van.jpg';
import furnaceOpenGasValve from '../assets/photos/jobs/lennox-furnace-opened-gas-valve-repair.jpg';
import newGasValve from '../assets/photos/jobs/new-resideo-gas-valve-lennox-furnace.jpg';
// Owner's Chicago boiler clean-and-check, sent 2026-12-30; resized, location data removed
import chiBoilerBurnersIn from '../assets/photos/jobs/chicago-boiler-burners-in-place.jpg';
import chiBoilerBurnersOut from '../assets/photos/jobs/chicago-boiler-burners-cleaned.jpg';
import chiBoilerBurnersWide from '../assets/photos/jobs/chicago-boiler-burners-cleaned-wide.jpg';
// Owner's Skokie job 2026-12-28 (inducer motor + flue pipe replacement), sent 2026-12-28; resized, location data removed
import skInducerDusty from '../assets/photos/jobs/skokie-inducer-motor-dusty-wheel.jpg';
import skOldFlue from '../assets/photos/jobs/skokie-old-flue-pipe-rust.jpg';
import skChimneyLiner from '../assets/photos/jobs/skokie-chimney-liner-flue-removed.jpg';
import skLuxaire from '../assets/photos/jobs/skokie-luxaire-furnace.jpg';
import oldGasValve from '../assets/photos/jobs/old-honeywell-gas-valve-removed.jpg';
import blowerMotorSkokie from '../assets/photos/jobs/furnace-blower-motor-removed-skokie.jpg';
import lsqOldFurnace from '../assets/photos/jobs/old-furnace-removed-lincoln-square.jpg';
import lsqOldBlower from '../assets/photos/jobs/old-furnace-blower-dusty-lincoln-square.jpg';
import lsqOldCoil from '../assets/photos/jobs/old-ac-coil-removed-lincoln-square.jpg';
import lsqDuctwork from '../assets/photos/jobs/fitting-ductwork-new-furnace-lincoln-square.jpg';
import lsqGasPiping from '../assets/photos/jobs/new-furnace-gas-piping-lincoln-square.jpg';
import lsqNewFurnace from '../assets/photos/jobs/new-goodman-furnace-installed-lincoln-square.jpg';
import lsqNewFurnaceFront from '../assets/photos/jobs/new-goodman-furnace-front-lincoln-square.jpg';
import lsqCleanup from '../assets/photos/jobs/furnace-install-cleanup-lincoln-square.jpg';
import lsqDelivered from '../assets/photos/jobs/new-goodman-furnace-delivered-lincoln-square.jpg';
import lsqDuctSeam from '../assets/photos/jobs/sheet-metal-duct-work-new-furnace-lincoln-square.jpg';
import lsqSetBeforeVent from '../assets/photos/jobs/new-furnace-set-before-venting-lincoln-square.jpg';
import lsq2Front from '../assets/photos/jobs/second-goodman-furnace-installed-lincoln-square.jpg';
import lsq2GasFlue from '../assets/photos/jobs/second-furnace-gas-piping-flue-lincoln-square.jpg';
import lsq2VentDuct from '../assets/photos/jobs/second-furnace-vent-and-duct-lincoln-square.jpg';
import lsq2Flame from '../assets/photos/jobs/second-furnace-flame-viewport-lincoln-square.jpg';

export interface Photo { src: ImageMetadata; alt: string }

export const photos = {
  rooftopMiniSplit: { src: rooftopMiniSplit, alt: 'Technician servicing a rooftop heat pump on a Chicago building, with neighborhood rooftops behind' },
  gangwayCondenser: { src: gangwayCondenser, alt: 'Technician working on an air conditioner condenser beside a brick building in Chicago' },
  gasPressureTest: { src: gasPressureTest, alt: 'Digital manometer measuring gas pressure on an open furnace during a diagnostic test' },
  furnaceDiagnostics: { src: furnaceDiagnostics, alt: 'High-efficiency furnace with the front panel removed for repair diagnostics' },
  rooftopSkyline: { src: rooftopSkyline, alt: 'Rooftop air conditioning unit with the Chicago skyline in the distance' },
  boilerCirculator: { src: boilerCirculator, alt: 'Boiler circulator pump and piping during a replacement in a basement' },
  newBoiler: { src: newBoiler, alt: 'Newly installed gas boiler with new piping, expansion tank and venting in a basement' },
  boilerControl: { src: boilerControl, alt: 'Boiler control box mounted above a red circulator pump on hot-water heating pipes' },
  airVentNew: { src: airVentNew, alt: 'New brass automatic air vent installed on a boiler supply pipe' },
  airVentCorroded: { src: airVentCorroded, alt: 'Corroded, leaking automatic air vent on a boiler before replacement' },
  heatExchanger: { src: heatExchanger, alt: 'Furnace heat exchanger removed from the cabinet during a repair' },
  gaugeGlassClogged: { src: gaugeGlassClogged, alt: 'Steam boiler gauge glass stained and clogged with rust and sediment, before cleaning' },
  gaugeGlassValve: { src: gaugeGlassValve, alt: 'Lower gauge glass valve on a steam boiler, its opening packed with rust sediment' },
  pigtailCleaned: { src: pigtailCleaned, alt: 'Technician holding a rust-packed fitting removed from a steam boiler during cleaning, with the water-level plate behind' },
  inducerInstalled: { src: inducerInstalled, alt: 'Replacement draft inducer motor mounted on a gas furnace next to the flue pipe' },
  thermostatModule: { src: thermostatModule, alt: 'Honeywell Home wireless equipment interface module wired to a high-efficiency gas furnace during a wireless thermostat installation' },
  wirelessThermostat: { src: wirelessThermostat, alt: 'Newly installed Honeywell Home wireless thermostat on a wall, set to heat and calling for heat' },
  inducerRemoved: { src: inducerRemoved, alt: 'Furnace draft inducer assembly with its blower wheel, removed from the furnace during an inducer replacement' },
  blowerWheelWashing: { src: blowerWheelWashing, alt: 'Furnace blower wheel and housing being rinsed outdoors with a hose during a blower cleaning' },
  corrodedFlue: { src: corrodedFlue, alt: 'Section of rusted, corroded flue vent pipe removed from a heating system' },
  boilerFeedValve: { src: boilerFeedValve, alt: 'Boiler water feed valve with a fast-fill lever on the supply line, between two ball shutoff valves, on a Skokie boiler job' },
  rustedVentChimney: { src: rustedVentChimney, alt: 'Rust around a metal vent pipe joint where it connects to the chimney, seen during a heating inspection in Lincoln Park' },
  corrodedBoilerPipe: { src: corrodedBoilerPipe, alt: 'Badly corroded steel boiler pipe and fitting above a circulator pump flange, on a Highland Park boiler job' },
  leakingFeedValve: { src: leakingFeedValve, alt: 'Old boiler pressure-reducing feed valve with rust and green corrosion at a leaking fitting, on a Highland Park boiler job' },
  scaledFeedValve: { src: scaledFeedValve, alt: 'Old boiler pressure-reducing feed valve removed from a hot-water heating system, its inlet packed with mineral scale, on a Lincolnwood boiler repipe' },
  corrodedZoneFittings: { src: corrodedZoneFittings, alt: 'Corroded brass and copper fittings cut open on hot-water boiler piping, next to a zone valve, on a Lincolnwood boiler repipe' },
  cuttingCirculatorPiping: { src: cuttingCirculatorPiping, alt: 'Technician cutting out rusted steel piping and an old circulator pump beside a hot-water boiler, the start of a full boiler repipe in Lincolnwood' },
  oldAcRoofBefore: { src: oldAcRoofBefore, alt: 'Old air conditioner condenser on a flat roof in Lincoln Park, Chicago, with a nitrogen cylinder set up beside it before the replacement' },
  oldAcRemoved: { src: oldAcRemoved, alt: 'The old AC condenser taken apart on the roof in Lincoln Park: compressor, coil, fan and panels ready to haul away' },
  newAcRoof: { src: newAcRoof, alt: 'New central air conditioner condenser installed on a pad on a flat Chicago roof in Lincoln Park' },
  newAcWiringRain: { src: newAcWiringRain, alt: 'Technician finishing the wiring and refrigerant connections on a new rooftop AC condenser in the rain, under an umbrella, in Lincoln Park' },
  furnaceR454bSensor: { src: furnaceR454bSensor, alt: 'Furnace and indoor coil connections during an AC replacement in Lincoln Park, with an R-454B refrigerant label and a leak sensor control box' },
  a2lControlBoard: { src: a2lControlBoard, alt: 'Refrigerant leak detection control board for an R-454B (A2L) air conditioner, mounted on the indoor unit with its sensor cable' },
  zonePanelWired: { src: zonePanelWired, alt: 'Honeywell HZ322 zone control panel mounted and wired in a Norridge home, before startup, with thermostat and damper wires run along the ceiling' },
  zonePanelNormal: { src: zonePanelNormal, alt: 'The HZ322 zone panel after startup in Normal Mode, zone lights on, on a zoning installation in Norridge' },
  ecobeeZoneThermostat: { src: ecobeeZoneThermostat, alt: 'ecobee smart thermostat set to Heat, one of the thermostats on a new zoned HVAC system in Norridge' },
  waterHeaterBefore: { src: waterHeaterBefore, alt: 'Gas water heater in Skokie before the repair: corroded copper and old fittings on top of the tank, with rust stains where water had been seeping' },
  waterHeaterAfter: { src: waterHeaterAfter, alt: 'The same water heater in Skokie after the repair: new stainless steel flexible water connectors, new fittings and a dry tank top' },
  spacepakOnVan: { src: spacepakOnVan, alt: 'New SpacePak high-velocity central air fan coil unit, still boxed, on the roof rack of our van for an apartment installation in Lincolnwood' },
  furnaceOpenGasValve: { src: furnaceOpenGasValve, alt: 'Lennox gas furnace in Lincolnwood with the upper door off for a gas valve replacement: inducer motor, pressure switch, gas valve and burners' },
  newGasValve: { src: newGasValve, alt: 'New Resideo gas valve installed on the gas line of a Lennox furnace in Lincolnwood, wired to the furnace control' },
  blowerMotorSkokie: { src: blowerMotorSkokie, alt: 'Furnace blower motor taken out of a gas furnace in Skokie during a blower motor replacement, with the furnace control board lit behind it' },
  lsqOldFurnace: { src: lsqOldFurnace, alt: 'The old gas furnace in a Lincoln Square home with its panels off, on the day it was replaced' },
  lsqOldBlower: { src: lsqOldBlower, alt: 'The old furnace blower assembly outside after removal, its motor and wheel caked with dust, Lincoln Square' },
  lsqOldCoil: { src: lsqOldCoil, alt: 'The old AC evaporator coil taken out from above the furnace and set in the hallway during a furnace replacement in Lincoln Square' },
  lsqDuctwork: { src: lsqDuctwork, alt: 'Technician measuring and fitting the sheet-metal duct connection above a new furnace in Lincoln Square, Chicago' },
  lsqGasPiping: { src: lsqGasPiping, alt: 'Gas piping with a drip leg connected to the gas valve of the new furnace, wiring and burners visible, Lincoln Square' },
  lsqNewFurnace: { src: lsqNewFurnace, alt: 'New Goodman gas furnace installed in a Lincoln Square home, with its vent pipe and supply duct connected' },
  lsqNewFurnaceFront: { src: lsqNewFurnaceFront, alt: 'Front of the new Goodman furnace with its doors on, after an emergency furnace replacement in Lincoln Square' },
  lsqCleanup: { src: lsqCleanup, alt: 'Technician vacuuming the floor around the new Goodman furnace after the install in Lincoln Square' },
  lsqDelivered: { src: lsqDelivered, alt: 'New Goodman furnace, still boxed and strapped, on a hand truck outside a yellow-brick building in Lincoln Square' },
  lsqDuctSeam: { src: lsqDuctSeam, alt: 'Technician fastening the new sheet-metal duct connection above a furnace, inside the duct, in Lincoln Square' },
  lsqSetBeforeVent: { src: lsqSetBeforeVent, alt: 'New gas furnace set in place with its front open, before the vent and duct were connected, Lincoln Square' },
  lsq2Front: { src: lsq2Front, alt: 'The second new Goodman furnace in the same Lincoln Square building, doors on, in a laundry closet' },
  lsq2GasFlue: { src: lsq2GasFlue, alt: 'Second new furnace in the Lincoln Square building with its gas line and drip leg connected and the flue pipe to the vent' },
  lsq2VentDuct: { src: lsq2VentDuct, alt: 'Vent pipe and supply duct connected on top of the second new furnace in the Lincoln Square building' },
  lsq2Flame: { src: lsq2Flame, alt: 'Blue burner flame visible through the viewport of the second new Goodman furnace after startup, Lincoln Square' },
  chiBoilerBurnersIn: { src: chiBoilerBurnersIn, alt: 'The burner tubes of a gas boiler in a Lakeview, Chicago basement, still in place under the heat exchanger, below the gas manifold and the Honeywell gas valve' },
  chiBoilerBurnersOut: { src: chiBoilerBurnersOut, alt: 'Nine burner tubes taken out of the same Lakeview boiler and laid on the basement floor after brushing, with the wire brush and the burner clips beside them' },
  chiBoilerBurnersWide: { src: chiBoilerBurnersWide, alt: 'The open Lakeview boiler with its burners out, showing the empty burner rack, the gas manifold and the gas valve above the cleaned burner tubes' },
  skInducerDusty: { src: skInducerDusty, alt: 'Old furnace inducer motor taken out of a Luxaire furnace in Skokie, its blower wheel caked with dust, next to the open burner compartment and gas valve' },
  skOldFlue: { src: skOldFlue, alt: 'The old flue pipe from the same Skokie furnace seen from above, with rust around its edge and seams' },
  skChimneyLiner: { src: skChimneyLiner, alt: 'The chimney liner opening in the basement wall in Skokie, with the old flue pipe taken off' },
  skLuxaire: { src: skLuxaire, alt: 'The Luxaire gas furnace in a Skokie basement, with a PVC drain line across the top and a Honeywell electronic air cleaner beside it' },
  oldGasValve: { src: oldGasValve, alt: 'The old Honeywell gas valve taken off the Lennox furnace in Lincolnwood, set in the box of the replacement part' },
  boilerRepipeAssembly: { src: boilerRepipeAssembly, alt: 'New copper near-boiler piping brazed and assembled ahead of time for a full hot-water boiler repipe in Lincolnwood' },
  drainingExpansionTank: { src: drainingExpansionTank, alt: 'Technician draining a hot-water boiler system at the expansion tank before a full repipe of the corroded boiler piping in Lincolnwood' },
  crawlSpaceFurnace: { src: crawlSpaceFurnace, alt: 'Horizontal gas furnace in a Lincoln Park crawl space with the access panel off during a service call, rust on the cabinet floor' },
  burnersCleaning: { src: burnersCleaning, alt: 'Boiler burner tubes removed and laid out for cleaning during a tune-up' },
  blowerWheel: { src: blowerWheel, alt: 'Furnace blower assembly removed and cleaned during maintenance' },
  zoneValves: { src: zoneValves, alt: 'Row of hydronic zone valves on boiler piping in a basement mechanical room' },
  uvSanitizer: { src: uvSanitizer, alt: 'Fresh-Aire UV APCO-X air sanitizer installed on a furnace duct' },
  humidifier: { src: humidifier, alt: 'Whole-home humidifier mounted on furnace ductwork' },
  acGauges: { src: acGauges, alt: 'Outdoor AC condenser with refrigerant gauge hoses connected for diagnostics' },
  boilerBurnerService: { src: boilerBurnerService, alt: 'Gas boiler with the burner access panel open during service' },
  steamBoiler: { src: steamBoiler, alt: 'Gas steam boiler with burner control, low-water cutoff and gauge glass in a basement' },
  rooftopCondenserSkyline: { src: rooftopCondenserSkyline, alt: 'Rooftop AC condenser on a flat roof with the Chicago skyline in the distance' },
  payneFurnace: { src: payneFurnace, alt: 'Payne gas furnace with PVC venting in a basement, technician tool bags beside it' },
  carrierFurnace: { src: carrierFurnace, alt: 'Carrier high-efficiency furnace with PVC vent and condensate piping in a utility room' },
  newCondenserRoof: { src: newCondenserRoof, alt: 'New Ameristar air conditioner condenser installed on a pad on a flat roof' },
  dirtyCondenserCoil: { src: dirtyCondenserCoil, alt: 'Outdoor AC condenser opened up, showing the coil, compressor and built-up debris before cleaning' },
  nitrogenTest: { src: nitrogenTest, alt: 'Nitrogen cylinder and regulator connected to an AC service valve for a leak pressure test' },
  horizontalFurnace: { src: horizontalFurnace, alt: 'Horizontal high-efficiency furnace installed in a tight space behind an opened wall' },
  coilBrushing: { src: coilBrushing, alt: 'Technician brushing the coil of an outdoor AC condenser during a tune-up' },
  fanCoilAssembly: { src: fanCoilAssembly, alt: 'Technician assembling a new hydronic fan coil unit inside an apartment' },
  coilCleanerSpray: { src: coilCleanerSpray, alt: 'Technician spraying coil cleaner into an opened AC condenser during maintenance' },
  zoneHumidifierWiring: { src: zoneHumidifierWiring, alt: 'Furnace with the panel open while a zone control board and humidifier controller are wired, a clamp meter on the duct' },
  blowerMotor: { src: blowerMotor, alt: 'New ECM blower motor mounted in a furnace blower housing during a repair' },
  miniSplitInstall: { src: miniSplitInstall, alt: 'Two technicians mounting a ductless mini-split outdoor unit, with a digital refrigerant manifold connected' },
} satisfies Record<string, Photo>;

/** Best photo per service category / service slug. */
export const categoryPhoto: Record<string, Photo> = {
  heating: photos.furnaceDiagnostics,
  cooling: photos.rooftopSkyline,
  'air-quality': photos.rooftopMiniSplit,
};
export const servicePhoto: Record<string, Photo> = {
  'boiler-repair': photos.boilerControl,
  'boiler-installation': photos.newBoiler,
  'furnace-repair': photos.heatExchanger,
  'furnace-installation': photos.carrierFurnace,
  'furnace-tune-up': photos.blowerWheel,
  'carbon-monoxide-safety': photos.corrodedFlue,
  'ac-repair': photos.acGauges,
  'ac-installation': photos.newCondenserRoof,
  'ac-tune-up': photos.coilBrushing,
  'mini-split-installation': photos.miniSplitInstall,
  'mini-split-repair': photos.rooftopMiniSplit,
  'heat-pump-installation': photos.rooftopMiniSplit,
  'heat-pump-repair': photos.rooftopMiniSplit,
  'refrigerant-leak-repair': photos.nitrogenTest,
  'thermostat-installation': photos.zoneHumidifierWiring,
  'uv-air-sanitizers': photos.uvSanitizer,
  'whole-home-humidifiers': photos.humidifier,
};

/** "Recent work" gallery (homepage + About): the owner's own job photos. */
export const recentWork: Photo[] = [
  photos.coilBrushing, photos.miniSplitInstall, photos.newBoiler, photos.steamBoiler,
  photos.coilCleanerSpray, photos.heatExchanger, photos.newCondenserRoof, photos.fanCoilAssembly,
];
