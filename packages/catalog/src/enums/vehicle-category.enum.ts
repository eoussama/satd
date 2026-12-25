/**
 * @description
 * What sort of vehicle a model is, by the words the open.mp documentation sorts them under.
 * It is for finding one in a list. The game sorts its vehicles in another way, by how each is built and driven.
 */
export const EVehicleCategory = {
  /**
   * @description
   * Planes
   */
  AIRPLANE: "Airplane",

  /**
   * @description
   * Motorbikes and bicycles
   */
  BIKE: "Bikes",

  /**
   * @description
   * Boats
   */
  BOAT: "Boats",

  /**
   * @description
   * Cars with an open roof
   */
  CONVERTIBLE: "Convertibles",

  /**
   * @description
   * Helicopters
   */
  HELICOPTER: "Helicopters",

  /**
   * @description
   * Trucks and vans
   */
  INDUSTRIAL: "Industrial",

  /**
   * @description
   * Lowriders
   */
  LOWRIDER: "Lowriders",

  /**
   * @description
   * Cars for rough ground
   */
  OFF_ROAD: "Off Road",

  /**
   * @description
   * The vehicles of the police, the fire department and other services
   */
  PUBLIC_SERVICE: "Public Service",

  /**
   * @description
   * Toys driven by remote control
   */
  RC_VEHICLE: "RC Vehicles",

  /**
   * @description
   * Saloons
   */
  SALOON: "Saloons",

  /**
   * @description
   * Sports cars
   */
  SPORT_VEHICLE: "Sport Vehicles",

  /**
   * @description
   * Station wagons
   */
  STATION_WAGON: "Station Wagons",

  /**
   * @description
   * Trailers
   */
  TRAILER: "Trailers",

  /**
   * @description
   * Whatever fits none of the others, such as a tractor or a hovercraft
   */
  UNIQUE_VEHICLE: "Unique Vehicles",
} as const;

export type TVehicleCategory = (typeof EVehicleCategory)[keyof typeof EVehicleCategory];
