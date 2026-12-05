using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Bookstore.Data.Migrations
{
    /// <inheritdoc />
    public partial class UpdateOrderStatusAndOrderItem : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(name: "ck_orders_status", table: "orders");

            migrationBuilder.DropCheckConstraint(
                name: "ck_order_items_price",
                table: "order_items"
            );

            migrationBuilder.RenameColumn(
                name: "price",
                table: "order_items",
                newName: "sale_price"
            );

            migrationBuilder.AddColumn<int>(
                name: "list_price",
                table: "order_items",
                type: "integer",
                nullable: false,
                defaultValue: 0
            );

            migrationBuilder.AddCheckConstraint(
                name: "ck_orders_status",
                table: "orders",
                sql: "status IN ('Pending','Confirmed','Shipping','Delivered','Cancelled')"
            );

            migrationBuilder.AddCheckConstraint(
                name: "ck_order_items_prices",
                table: "order_items",
                sql: "list_price >= 0 AND sale_price >= 0 AND sale_price <= list_price"
            );
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(name: "ck_orders_status", table: "orders");

            migrationBuilder.DropCheckConstraint(
                name: "ck_order_items_prices",
                table: "order_items"
            );

            migrationBuilder.DropColumn(name: "list_price", table: "order_items");

            migrationBuilder.RenameColumn(
                name: "sale_price",
                table: "order_items",
                newName: "price"
            );

            migrationBuilder.AddCheckConstraint(
                name: "ck_orders_status",
                table: "orders",
                sql: "status IN ('Pending','Confirmed','Shipped','Delivered','Cancelled')"
            );

            migrationBuilder.AddCheckConstraint(
                name: "ck_order_items_price",
                table: "order_items",
                sql: "price >= 0"
            );
        }
    }
}
