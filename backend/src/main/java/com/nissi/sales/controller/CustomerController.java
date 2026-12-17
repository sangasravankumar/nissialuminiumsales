package com.nissi.sales.controller;

import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.common.dto.PagedResponse;
import com.nissi.sales.dto.customer.CustomerDtos.*;
import com.nissi.sales.service.CustomerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/shop/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    public ApiResponse<List<CustomerResponse>> search(@RequestParam(required = false) String q) {
        return ApiResponse.ok(customerService.search(q));
    }

    @GetMapping("/paged")
    public ApiResponse<PagedResponse<CustomerResponse>> searchPaged(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(customerService.searchPaged(q, page, size));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<CustomerResponse> create(@Valid @RequestBody CustomerRequest request) {
        return ApiResponse.ok("Customer registered", customerService.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<CustomerResponse> update(@PathVariable Long id, @Valid @RequestBody CustomerRequest request) {
        return ApiResponse.ok("Customer updated", customerService.update(id, request));
    }

    @GetMapping("/{id}/history")
    public ApiResponse<CustomerHistoryResponse> history(@PathVariable Long id) {
        return ApiResponse.ok(customerService.getHistory(id));
    }
}
