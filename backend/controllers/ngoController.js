const NGO = require('../models/NGO');
const User = require('../models/User');

/**
 * @desc    Get profile for currently authenticated NGO
 * @route   GET /api/ngos/profile
 * @access  Private (NGO only)
 */
const getMyProfile = async (req, res, next) => {
  try {
    const ngo = await NGO.findOne({ userId: req.user._id }).populate({
      path: 'userId',
      select: 'name email phone role isVerified verificationStatus profileImage',
    });

    if (!ngo) {
      return res.status(404).json({
        status: 'fail',
        message: 'NGO profile not found.',
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        ngo,
      },
    });
  } catch (error) {
    console.error('Get NGO Profile Error:', error);
    next(error);
  }
};

/**
 * @desc    Update NGO profile details
 * @route   PUT /api/ngos/profile
 * @access  Private (NGO only)
 */
const updateMyProfile = async (req, res, next) => {
  try {
    const {
      organizationName,
      contactPerson,
      phone,
      officeAddress,
      city,
      state,
      postalCode,
      operationalRadius,
      serviceAreas,
      taxExemption80GNumber,
    } = req.body;

    const ngo = await NGO.findOne({ userId: req.user._id });
    if (!ngo) {
      return res.status(404).json({
        status: 'fail',
        message: 'NGO profile not found.',
      });
    }

    if (organizationName) ngo.organizationName = organizationName.trim();
    if (contactPerson) ngo.contactPerson = contactPerson.trim();
    if (phone) ngo.phone = phone.trim();
    if (officeAddress) ngo.officeAddress = officeAddress.trim();
    if (city) ngo.city = city.trim();
    if (state) ngo.state = state.trim();
    if (postalCode) ngo.postalCode = postalCode.trim();
    if (operationalRadius && !isNaN(Number(operationalRadius))) {
      ngo.operationalRadius = Number(operationalRadius);
    }
    if (serviceAreas && Array.isArray(serviceAreas)) {
      ngo.serviceAreas = serviceAreas;
    }
    if (taxExemption80GNumber !== undefined) {
      ngo.taxExemption80GNumber = taxExemption80GNumber.trim();
      ngo.taxExemption80G = !!taxExemption80GNumber.trim();
    }

    await ngo.save();

    res.status(200).json({
      status: 'success',
      message: 'NGO profile updated successfully.',
      data: {
        ngo,
      },
    });
  } catch (error) {
    console.error('Update NGO Profile Error:', error);
    next(error);
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
};
