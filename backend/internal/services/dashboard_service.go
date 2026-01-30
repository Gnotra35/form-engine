package services

import (
	"fmt"

	repository "identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/domain"


	"github.com/google/uuid"
)

type DashboardService struct {
	Repo *repository.PostgresDB
}

func NewDashboardService(repo *repository.PostgresDB) *DashboardService {
	return &DashboardService{Repo: repo}
}

type AdminStats struct {
	TotalRevenue     string `json:"totalRevenue"`
	MonthlyGrowth    string `json:"monthlyGrowth"`
	TotalVendors     int64  `json:"totalVendors"`
	TotalClients     int64  `json:"totalClients"`
	ActiveWorkOrders int64  `json:"activeWorkOrders"`
	PendingBatches   int64  `json:"pendingBatches"`
	InProduction     int64  `json:"inProduction"`
	TotalEntries     int64  `json:"totalEntries"`
}

func (s *DashboardService) GetAdminStats() (*AdminStats, error) {
	var vendorCount, clientCount, activeWO, pendingB, inProd, totalEnt int64
	s.Repo.DB.Model(&domain.User{}).Where("role = ?", domain.RoleVendor).Count(&vendorCount)
	s.Repo.DB.Model(&domain.User{}).Where("role IN ?", []domain.Role{domain.RoleClient, domain.RoleVendorClient}).Count(&clientCount)
	s.Repo.DB.Model(&domain.Batch{}).Where("status IN ?", []domain.BatchStatus{domain.BatchStatusProcessing, domain.BatchStatusValidated}).Count(&activeWO)
	s.Repo.DB.Model(&domain.Batch{}).Where("status = ?", domain.BatchStatusSubmitted).Count(&pendingB)
	s.Repo.DB.Model(&domain.Batch{}).Where("status = ?", domain.BatchStatusProcessing).Count(&inProd)
	s.Repo.DB.Model(&domain.BatchItem{}).Count(&totalEnt)

	var totalRev float64
	s.Repo.DB.Model(&domain.Batch{}).Where("status = ?", domain.BatchStatusCompleted).Select("sum(total_price)").Scan(&totalRev)

	return &AdminStats{
		TotalRevenue:     fmt.Sprintf("₹%.2f", totalRev),
		MonthlyGrowth:    "+5.2%",
		TotalVendors:     vendorCount,
		TotalClients:     clientCount,
		ActiveWorkOrders: activeWO,
		PendingBatches:   pendingB,
		InProduction:     inProd,
		TotalEntries:     totalEnt,
	}, nil
}

type VendorStats struct {
	MyClients       int64 `json:"myClients"`
	ActiveForms     int64 `json:"activeForms"`
	BatchesSent     int64 `json:"batchesSent"`
	PendingRequests int64 `json:"pendingRequests"`
	TotalEntries    int64 `json:"totalEntries"`
}

func (s *DashboardService) GetVendorStats(vendorUserID uuid.UUID) (*VendorStats, error) {
	var vendor domain.VendorProfile
	if err := s.Repo.DB.Where("user_id = ?", vendorUserID).First(&vendor).Error; err != nil {
		return nil, err
	}

	var clientCount, batchCount, pendingReq, totalEnt int64
	s.Repo.DB.Model(&domain.ClientProfile{}).Where("vendor_id = ?", vendor.ID).Count(&clientCount)
	s.Repo.DB.Model(&domain.Batch{}).Where("vendor_id = ?", vendorUserID).Count(&batchCount)
	s.Repo.DB.Model(&domain.Batch{}).Where("vendor_id = ? AND status = ?", vendorUserID, domain.BatchStatusSubmitted).Count(&pendingReq)
	s.Repo.DB.Model(&domain.BatchItem{}).Joins("JOIN batches ON batches.id = batch_items.batch_id").Where("batches.vendor_id = ?", vendorUserID).Count(&totalEnt)

	var formCount int64
	s.Repo.DB.Model(&domain.FormAssignment{}).Where("assignee_id = ?", vendorUserID).Count(&formCount)

	return &VendorStats{
		MyClients:       clientCount,
		ActiveForms:     formCount,
		BatchesSent:     batchCount,
		PendingRequests: pendingReq,
		TotalEntries:    totalEnt,
	}, nil
}

type ClientStats struct {
	TotalEmployees     int64  `json:"totalEmployees"`
	PendingSubmissions int64  `json:"pendingSubmissions"`
	ActiveBatches      int64  `json:"activeBatches"`
	ActiveWorkOrders   int64  `json:"activeWorkOrders"`
	UnpaidInvoices     string `json:"unpaidInvoices"`
	TotalForms         int64  `json:"totalForms"`
}

func (s *DashboardService) GetClientStats(clientUserID uuid.UUID) (*ClientStats, error) {
	var empCount, pendingSub, activeB, activeWO, formCount int64
	s.Repo.DB.Model(&domain.User{}).Where("id IN (SELECT id FROM users WHERE role = 'EMPLOYEE' AND id IN (SELECT user_id FROM client_profiles WHERE vendor_id IS NOT NULL))").Count(&empCount) // This query needs to be more accurate based on client_id in profiles
	
	// Correct employee count for client
	var clientProfile domain.ClientProfile
	if err := s.Repo.DB.Where("user_id = ?", clientUserID).First(&clientProfile).Error; err == nil {
		s.Repo.DB.Model(&domain.EmployeeProfile{}).Where("client_id = ?", clientProfile.ID).Count(&empCount)
	}

	s.Repo.DB.Model(&domain.FormAssignment{}).Where("assignee_id = ?", clientUserID).Count(&formCount)
	
	s.Repo.DB.Model(&domain.FormAssignment{}).Where("parent_assignment_id IN (SELECT id FROM form_assignments WHERE assignee_id = ?)", clientUserID).Where("status = ?", domain.AssignmentStatusPending).Count(&pendingSub)
	
	s.Repo.DB.Model(&domain.Batch{}).Where("client_id = ? AND status NOT IN ?", clientUserID, []domain.BatchStatus{domain.BatchStatusCompleted, domain.BatchStatusCancelled}).Count(&activeB)
	s.Repo.DB.Model(&domain.Batch{}).Where("client_id = ? AND status IN ?", clientUserID, []domain.BatchStatus{domain.BatchStatusValidated, domain.BatchStatusProcessing}).Count(&activeWO)

	return &ClientStats{
		TotalEmployees:     empCount,
		PendingSubmissions: pendingSub,
		ActiveBatches:      activeB,
		ActiveWorkOrders:   activeWO,
		UnpaidInvoices:     "₹0.00",
		TotalForms:         formCount,
	}, nil
}


