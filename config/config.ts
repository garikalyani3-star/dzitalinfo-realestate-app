// Base configuration and PHP API endpoints for Dzitalinfo Real Estate App

export const CONFIG = {
  // Me real PHP API base URL ikkada pettandi (e.g. https://your-actual-domain.com/api)
  API_BASE_URL:
    process.env.EXPO_PUBLIC_API_URL || 'https://your-domain.com/api',
  UPLOADS_BASE_URL:
    process.env.EXPO_PUBLIC_UPLOADS_URL || 'https://your-domain.com/api/uploads',
  REQUEST_TIMEOUT_MS: 15000,
} as const;

export const ENDPOINTS = {
  // Auth & Users
  LOGIN: 'login.php',
  REGISTER_CUSTOMER: 'register_customers.php',
  USERS: 'users.php',

  // Properties
  GET_PROPERTIES: 'get_properties.php',
  GET_USER_PROPERTIES: 'get_user_properties.php',
  PROPERTIES: 'properties.php',
  UPLOAD_PROPERTY: 'upload_property.php',
  PROPERTY_DETAILS: 'details.php',

  // Locations & Categories
  LOCATIONS: 'locations.php',
  POPULAR_LOCATIONS: 'get_popular_locations.php',
  SUB_LOCATIONS: 'get_sub_locations.php',
  CATEGORIES: 'categories.php',
  SEARCH_DATA: 'get_search_data.php',

  // Enquiries, Payments & Site Info
  ENQUIRY: 'enquiry.php',
  USER_ENQUIRIES: 'get_users_enquiry.php',
  PAYMENTS: 'payments.php',
  COMMISSIONS: 'customer_commissions.php',
  ACCOUNTS: 'accounts.php',
  SETTINGS: 'get_settings.php',
  SLIDER: 'slider.php',
  ABOUT: 'get_about.php',
  CONTACT: 'contact.php',
} as const;