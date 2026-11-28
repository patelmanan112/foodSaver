const FoodListing = require('../models/FoodListing');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const Notification = require('../models/Notification');

let timer = null;

/**
 * Checks for past-deadline food listings, transitions them to 'expired',
 * and alerts relevant restaurants and NGOs.
 */
async function checkAndExpireListings() {
  const now = new Date();

  try {
    // 1. Auto-expire past-deadline 'available' listings
    const expiredAvailable = await FoodListing.find({
      status: 'available',
      pickupDeadline: { $lte: now },
    }).populate('restaurantId');

    for (const listing of expiredAvailable) {
      listing.status = 'expired';
      await listing.save();

      // Notify restaurant owner
      if (listing.restaurantId?.userId) {
        await Notification.create({
          recipientUserId: listing.restaurantId.userId,
          title: 'Food Listing Expired ⏳',
          message: `The pickup cutoff for "${listing.foodName}" has passed. The listing has been marked as expired for food safety.`,
          type: 'expiry_reminder',
          relatedListingId: listing._id,
        }).catch((err) => console.error('Expiry notification error:', err.message));
      }
    }

    // 2. Auto-expire uncollected 'reserved' listings past deadline
    const expiredReserved = await FoodListing.find({
      status: 'reserved',
      pickupDeadline: { $lte: now },
    })
      .populate('restaurantId')
      .populate('claimedBy');

    for (const listing of expiredReserved) {
      listing.status = 'expired';
      await listing.save();

      // Notify Restaurant
      if (listing.restaurantId?.userId) {
        await Notification.create({
          recipientUserId: listing.restaurantId.userId,
          title: 'Pickup Window Missed ⚠️',
          message: `The pickup deadline for reserved food "${listing.foodName}" has passed without collection. Marked as expired.`,
          type: 'expiry_reminder',
          relatedListingId: listing._id,
        }).catch((err) => console.error('Expiry notification error:', err.message));
      }

      // Notify NGO
      if (listing.claimedBy?.userId) {
        await Notification.create({
          recipientUserId: listing.claimedBy.userId,
          title: 'Pickup Expired ⚠️',
          message: `Your reservation for "${listing.foodName}" at ${
            listing.restaurantId?.restaurantName || 'the kitchen'
          } was not completed before the food safety deadline.`,
          type: 'expiry_reminder',
          relatedListingId: listing._id,
        }).catch((err) => console.error('Expiry notification error:', err.message));
      }
    }

    if (expiredAvailable.length > 0 || expiredReserved.length > 0) {
      console.log(
        `🧹 [Food Safety Expiration] Auto-expired ${expiredAvailable.length} available and ${expiredReserved.length} reserved listings.`
      );
    }
  } catch (error) {
    console.error('💥 [Food Safety Expiration] Error during sweep:', error.message);
  }
}

/**
 * Starts the automated expiration background service
 * @param {number} intervalMs - Execution interval in ms (default: 5 minutes)
 */
function startExpirationService(intervalMs = 5 * 60 * 1000) {
  if (timer) return;

  // Run immediate first pass
  checkAndExpireListings();

  // Schedule recurring checks
  timer = setInterval(checkAndExpireListings, intervalMs);
  if (timer.unref) {
    timer.unref(); // Don't hold Node process open during graceful shutdown
  }

  console.log(`⏱️ [Food Safety Service] Automated listing expiration scheduler active (interval: ${intervalMs / 1000}s).`);
}

/**
 * Stops the expiration background service
 */
function stopExpirationService() {
  if (timer) {
    clearInterval(timer);
    timer = null;
    console.log('🛑 [Food Safety Service] Expiration scheduler stopped.');
  }
}

module.exports = {
  checkAndExpireListings,
  startExpirationService,
  stopExpirationService,
};
